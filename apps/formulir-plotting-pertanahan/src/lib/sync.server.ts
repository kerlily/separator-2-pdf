// Mengirim salinan permohonan ke Supabase dan Firebase (Firestore).
// Setiap tujuan hanya aktif jika secret-nya sudah diisi di Settings → Secrets.
type Row = Record<string, string | number | null>;
const env = (k: string) => (process.env as Record<string, string | undefined>)[k];

export async function syncKeLuar(row: Row) {
  const hasil = await Promise.allSettled([keSupabase(row), keFirebase(row)]);
  hasil.forEach(h => h.status === 'rejected' && console.error('Sinkronisasi gagal:', h.reason));
}

async function keSupabase(row: Row) {
  const url = env('ZITE_PLOTTINGURL');
  const key = env('ZITE_PLOTTINGAPI');
  if (!url || !key) return;
  const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${env('ZITE_SUPABASE_TABLE') || 'permohonan_plotting'}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
}

async function keFirebase(row: Row) {
  const raw = env('ZITE_FIREBASE_SERVICE_ACCOUNT');
  if (!raw) return;
  const sa = JSON.parse(raw) as { project_id: string; client_email: string; private_key: string };
  const token = await googleToken(sa);
  const fields = Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k, v == null ? { nullValue: null } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }]),
  );
  const col = env('ZITE_FIREBASE_COLLECTION') || 'permohonan_plotting';
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${col}?documentId=${row.id}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(`Firebase ${res.status}: ${await res.text()}`);
}

const b64url = (b: ArrayBuffer | string) =>
  btoa(typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function googleToken(sa: { client_email: string; private_key: string }) {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }))}`;
  const pem = sa.private_key.replace(/-----[^-]+-----|\s|\\n/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${unsigned}.${b64url(sig)}`,
  });
  if (!res.ok) throw new Error(`Token Google ${res.status}`);
  return ((await res.json()) as { access_token: string }).access_token;
}
