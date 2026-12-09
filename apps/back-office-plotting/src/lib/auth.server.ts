import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server';
import { ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';

const COOKIE = 'bo_sesi';
const HARI = 7;
const enc = new TextEncoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const sha256 = async (s: string) => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iter: number) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, key, 256));
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$100000$${b64(salt)}$${await pbkdf2(password, salt, 100000)}`;
}

async function cocok(password: string, stored: string) {
  const [, iter, salt, hash] = stored.split('$');
  const h = await pbkdf2(password, unb64(salt), Number(iter));
  return h.length === hash.length && [...h].every((c, i) => c === hash[i]);
}

export type Staf = {
  email: string;
  nama: string;
  nip: string;
  koordinatorId: string | null;
  petugasId: string | null;
  perluGantiPassword: boolean;
};

async function cariStaf(email: string) {
  const e = email.trim().toLowerCase();
  const [k, p] = await Promise.all([
    zite.koordinator.findAll({ filters: { email: { contains: e } }, limit: 20 }),
    zite.petugasPemetaan.findAll({ filters: { email: { contains: e } }, limit: 20 }),
  ]);
  const koor = k.records.find(r => r.email?.toLowerCase() === e) ?? null;
  const pet = p.records.find(r => r.email?.toLowerCase() === e) ?? null;
  return { e, koor, pet };
}

const keStaf = ({ e, koor, pet }: Awaited<ReturnType<typeof cariStaf>>): Staf | null =>
  koor || pet
    ? {
        email: e,
        nama: koor?.nama || pet?.namaPetugas || e,
        nip: koor?.nip || pet?.nip || '',
        koordinatorId: koor?.id ?? null,
        petugasId: pet?.id ?? null,
        perluGantiPassword: !((koor?.passwordHash || !koor) && (pet?.passwordHash || !pet)),
      }
    : null;

/** Staf yang sedang login (dari cookie sesi), atau null. */
export async function stafSaatIni(): Promise<Staf | null> {
  const token = getCookie(COOKIE);
  if (!token) return null;
  const { records } = await zite.sesiLogin.findAll({ filters: { tokenHash: await sha256(token) }, limit: 1 });
  const s = records[0];
  if (!s?.email || !s.kedaluwarsa || new Date(s.kedaluwarsa) < new Date()) return null;
  return keStaf(await cariStaf(s.email));
}

export async function wajibStaf() {
  const s = await stafSaatIni();
  if (!s) throw new ZiteError('UNAUTHORIZED', 'Sesi berakhir, silakan login kembali');
  return s;
}

export async function login(email: string, password: string) {
  const found = await cariStaf(email);
  const recs = [found.koor, found.pet].filter(Boolean) as { passwordHash?: string; passwordAwal?: string }[];
  let ok = false;
  for (const r of recs) {
    if (r.passwordHash ? await cocok(password, r.passwordHash) : !!r.passwordAwal && r.passwordAwal === password) ok = true;
  }
  if (!ok) throw new ZiteError('UNAUTHORIZED', 'Email atau password salah');
  const token = b64(crypto.getRandomValues(new Uint8Array(32)));
  await zite.sesiLogin.create({
    record: { tokenHash: await sha256(token), email: found.e, kedaluwarsa: new Date(Date.now() + HARI * 864e5).toISOString() },
  });
  setCookie(COOKIE, token, { httpOnly: true, secure: true, sameSite: 'none', partitioned: true, path: '/', maxAge: HARI * 86400 });
  return keStaf(found)!;
}

export async function logout() {
  const token = getCookie(COOKIE);
  if (token) {
    const { records } = await zite.sesiLogin.findAll({ filters: { tokenHash: await sha256(token) }, limit: 5 });
    await Promise.all(records.map(r => zite.sesiLogin.delete({ id: r.id })));
  }
  deleteCookie(COOKIE, { path: '/', secure: true, sameSite: 'none', partitioned: true });
}

export async function gantiPassword(staf: Staf, lama: string, baru: string) {
  const found = await cariStaf(staf.email);
  const recs = [found.koor, found.pet].filter(Boolean) as { passwordHash?: string; passwordAwal?: string }[];
  let ok = false;
  for (const r of recs) {
    if (r.passwordHash ? await cocok(lama, r.passwordHash) : r.passwordAwal === lama) ok = true;
  }
  if (!ok) throw new ZiteError('BAD_REQUEST', 'Password lama salah');
  const hash = await hashPassword(baru);
  await Promise.all([
    found.koor && zite.koordinator.update({ id: found.koor.id, record: { passwordHash: hash, passwordAwal: '' } }),
    found.pet && zite.petugasPemetaan.update({ id: found.pet.id, record: { passwordHash: hash, passwordAwal: '' } }),
  ]);
}
