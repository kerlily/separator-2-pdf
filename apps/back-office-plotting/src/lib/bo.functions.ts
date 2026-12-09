import { z } from 'zod';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { gantiPassword, login, logout, stafSaatIni, wajibStaf, type Staf } from './auth.server';
import { buatBeritaAcara } from './berita.server';

const ids = (v: string | string[] | undefined | null) => [v ?? []].flat();

async function peran(s: Staf) {
  const p = await zite.petugasPemetaan.findAll({ limit: 200 });
  return {
    koordinator: !!s.koordinatorId,
    petugasId: s.petugasId,
    nama: s.nama,
    nip: s.nip,
    semuaPetugas: p.records.map(r => ({ id: r.id, nama: r.namaPetugas ?? '', nip: r.nip ?? '', wilayah: r.wilayah ?? '', aktif: !!r.aktif })),
  };
}

export const ambilPeran = publicFn({ method: 'GET', description: 'Staf yang sedang login beserta perannya' }).handler(async () => {
  const s = await stafSaatIni();
  if (!s) return null;
  return { ...(await peran(s)), email: s.email, perluGantiPassword: s.perluGantiPassword };
});

export const masuk = publicFn({ method: 'POST', description: 'Login staf dengan email dan password' })
  .validator(z.object({ email: z.string().email(), password: z.string().min(1).max(200) }))
  .handler(async ({ data }) => {
    const s = await login(data.email, data.password);
    return { perluGantiPassword: s.perluGantiPassword };
  });

export const keluar = publicFn({ method: 'POST', description: 'Logout staf' }).handler(async () => {
  await logout();
});

export const ubahPassword = publicFn({ method: 'POST', description: 'Staf mengganti password miliknya' })
  .validator(z.object({ lama: z.string().min(1), baru: z.string().min(8, { error: 'Password minimal 8 karakter' }).max(200) }))
  .handler(async ({ data }) => {
    await gantiPassword(await wajibStaf(), data.lama, data.baru);
  });

type Rec = Awaited<ReturnType<typeof zite.permohonanPlotting.findOne>>;
const toView = (p: NonNullable<Rec>, namaPetugas: Map<string, string>) => ({
  id: p.id,
  nomor: p.nomorPermohonan ?? 0,
  nomorBerkas: p.nomorBerkas || `#${p.nomorPermohonan ?? ''}`,
  namaPemohon: p.namaPemohon ?? '',
  namaNotaris: p.namaNotaris ?? '',
  nomorWa: p.nomorWa ?? '',
  wilayah: p.wilayah ?? '',
  kecamatan: p.kecamatan ?? '',
  desa: p.desaKelurahan ?? '',
  kodeWilayah: p.kodeWilayah ?? '',
  jenisHak: p.jenisHak ?? '',
  nomorHak: p.nomorHak ?? '',
  nomorSu: p.nomorSu ?? '',
  tahunSu: p.tahunSu ?? '',
  keperluan: p.keperluan ?? '',
  status: p.status ?? 'Baru',
  catatan: p.catatanTerakhir ?? '',
  petugasId: ids(p.petugasPemetaan)[0] ?? null,
  petugas: namaPetugas.get(ids(p.petugasPemetaan)[0] ?? '') ?? '',
  tanggal: p.tanggalMasuk ?? '',
  uploadSu: (p.uploadSu ?? []).map(a => ({ url: a.url, filename: a.filename })),
  uploadKoordinat: (p.uploadKoordinat ?? []).map(a => ({ url: a.url, filename: a.filename })),
  hasil: (p.hasilPlotting ?? []).map(a => ({ url: a.url, filename: a.filename })),
  jenisNib: p.jenisNib ?? 'NIB',
  nib: p.nib ?? '',
  hasilValidasi: p.hasilValidasi ?? '',
  x: p.koordinatX ?? '',
  y: p.koordinatY ?? '',
  screenshot: (p.screenshotPlotting ?? []).map(a => ({ url: a.url, filename: a.filename })),
  beritaAcara: (p.beritaAcara ?? []).map(a => ({ url: a.url, filename: a.filename })),
});
export type Permohonan = ReturnType<typeof toView>;

export const daftarPermohonan = publicFn({ method: 'GET', description: 'Daftar permohonan sesuai peran pengguna' }).handler(
  async () => {
    const r = await peran(await wajibStaf());
    const { records } = await zite.permohonanPlotting.findAll({
      ...(r.koordinator ? {} : { filters: { petugasPemetaan: r.petugasId! } }),
      sort: [{ field: 'nomorPermohonan', direction: 'desc' }],
      limit: 2000,
    });
    const nama = new Map(r.semuaPetugas.map(p => [p.id, p.nama]));
    return records.map(p => toView(p, nama));
  },
);

async function muatDenganAkses(id: string) {
  const s = await wajibStaf();
  const [r, p] = await Promise.all([peran(s), zite.permohonanPlotting.findOne({ id })]);
  if (!p || (!r.koordinator && !(r.petugasId && ids(p.petugasPemetaan).includes(r.petugasId)))) {
    throw new ZiteError('NOT_FOUND', 'Permohonan tidak ditemukan');
  }
  return { r, p };
}

export const detailPermohonan = publicFn({ method: 'GET', description: 'Detail dan riwayat satu permohonan' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const { r, p } = await muatDenganAkses(data.id);
    const { records } = await zite.riwayatPermohonan.findAll({ filters: { permohonan: p.id }, limit: 500 });
    return {
      permohonan: toView(p, new Map(r.semuaPetugas.map(x => [x.id, x.nama]))),
      riwayat: records
        .map(x => ({ id: x.id, status: x.status ?? '', catatan: x.catatan ?? '', oleh: x.oleh ?? '', waktu: x.waktu ?? '' }))
        .sort((a, b) => a.waktu.localeCompare(b.waktu)),
    };
  });

const file = z.object({ url: z.string().url(), filename: z.string() });
const HASIL = ['Valid Tekstual dan Spasial', 'Penataan Batas', 'Tidak Dapat Diproses (Koordinat Salah)', 'Tumpang Tindih'] as const;
const perluPdf = (h: string) => h === 'Valid Tekstual dan Spasial' || h === 'Penataan Batas';
const angka = /^-?\d+(\.\d+)?$/;
async function koordinatorWilayah(wilayah: string) {
  const { records } = await zite.koordinator.findAll({ limit: 100 });
  return records.find(k => k.wilayah === wilayah) ?? records[0];
}

export const aksiPermohonan = publicFn({ method: 'POST', description: 'Memindahkan permohonan ke tahap berikutnya' })
  .validator(
    z.object({
      id: z.string(),
      aksi: z.enum(['mulai', 'serahkan', 'perbaikan', 'selesai', 'tugaskan']),
      catatan: z.string().max(2000).optional(),
      hasil: z.array(file).max(5).optional(),
      plot: z
        .object({
          hasilValidasi: z.enum(HASIL),
          jenisNib: z.enum(['NIB', 'NIBEL']),
          nib: z.string(),
          x: z.string(),
          y: z.string(),
          screenshot: file.optional(),
        })
        .refine(v => !perluPdf(v.hasilValidasi) || (v.jenisNib === 'NIB' ? /^\d{5}$/ : /^\d{9}$/).test(v.nib), { error: 'NIB harus 5 angka, NIBEL 9 angka' })
        .refine(v => !perluPdf(v.hasilValidasi) || (angka.test(v.x) && angka.test(v.y)), { error: 'Nilai X dan Y harus angka' })
        .refine(v => !perluPdf(v.hasilValidasi) || !!v.screenshot, { error: 'Unggah screenshot plotting' })
        .optional(),
      petugasId: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { r, p } = await muatDenganAkses(data.id);
    const status = p.status ?? 'Baru';
    const milikSaya = r.koordinator || (!!r.petugasId && ids(p.petugasPemetaan).includes(r.petugasId));
    const tolak = (m: string) => { throw new ZiteError('FORBIDDEN', m); };
    const catatan = data.catatan?.trim() ?? '';
    let baru = status;
    const update: Record<string, unknown> = {};

    switch (data.aksi) {
      case 'mulai':
        if (!milikSaya || !['Baru', 'Perbaikan'].includes(status)) tolak('Permohonan tidak bisa dikerjakan saat ini');
        baru = 'Dikerjakan';
        break;
      case 'serahkan':
        if (!milikSaya || status !== 'Dikerjakan') tolak('Permohonan belum dalam tahap dikerjakan');
        if (!data.plot) throw new ZiteError('BAD_REQUEST', 'Lengkapi NIB, koordinat, dan screenshot plotting');
        baru = 'Diperiksa Koordinator';
        if (perluPdf(data.plot.hasilValidasi)) {
          Object.assign(update, {
            jenisNib: data.plot.jenisNib,
            nib: data.plot.nib,
            koordinatX: data.plot.x,
            koordinatY: data.plot.y,
            screenshotPlotting: [data.plot.screenshot!],
            hasilValidasi: data.plot.hasilValidasi,
          });
          const k = await koordinatorWilayah(p.wilayah ?? '');
          const ba = await renderBerita(p, { ...data.plot, screenshot: data.plot.screenshot! }, r.nama, r.nip, k?.nama ?? '', k?.nip ?? '');
          update.beritaAcara = [ba];
          update.hasilPlotting = [ba];
        } else {
          Object.assign(update, { hasilValidasi: data.plot.hasilValidasi, nib: '', koordinatX: '', koordinatY: '', screenshotPlotting: [], beritaAcara: [], hasilPlotting: [] });
        }
        break;
      case 'perbaikan':
        if (!r.koordinator || status !== 'Diperiksa Koordinator') tolak('Hanya koordinator saat tahap pemeriksaan');
        if (!catatan) throw new ZiteError('BAD_REQUEST', 'Tuliskan catatan perbaikan');
        baru = 'Perbaikan';
        break;
      case 'selesai':
        if (!r.koordinator || status !== 'Diperiksa Koordinator') tolak('Hanya koordinator saat tahap pemeriksaan');
        baru = 'Selesai';
        if (perluPdf(p.hasilValidasi ?? '') && p.nib && p.screenshotPlotting?.[0]) {
          const pet = r.semuaPetugas.find(x => x.id === ids(p.petugasPemetaan)[0]);
          const ba = await renderBerita(
            p,
            { jenisNib: p.jenisNib ?? 'NIB', hasilValidasi: p.hasilValidasi ?? 'Valid Tekstual dan Spasial', nib: p.nib, x: p.koordinatX ?? '', y: p.koordinatY ?? '', screenshot: { url: p.screenshotPlotting[0].url } },
            pet?.nama ?? '',
            pet?.nip ?? '',
            r.nama,
            r.nip,
          );
          update.beritaAcara = [ba];
          update.hasilPlotting = [ba];
        }
        break;
      case 'tugaskan': {
        if (!r.koordinator || status === 'Selesai') tolak('Hanya koordinator yang dapat menugaskan petugas');
        const pet = r.semuaPetugas.find(x => x.id === data.petugasId);
        if (!pet) throw new ZiteError('BAD_REQUEST', 'Petugas tidak ditemukan');
        update.petugasPemetaan = [pet.id];
        await Promise.all([
          zite.permohonanPlotting.update({ id: p.id, record: update }),
          zite.riwayatPermohonan.create({ record: { status: 'Ditugaskan', permohonan: [p.id], catatan: `Ditugaskan ke ${pet.nama}`, oleh: r.nama } }),
        ]);
        return;
      }
    }
    await Promise.all([
      zite.permohonanPlotting.update({ id: p.id, record: { ...update, status: baru, catatanTerakhir: catatan } }),
      zite.riwayatPermohonan.create({ record: { status: baru, permohonan: [p.id], catatan, oleh: r.nama } }),
    ]);
  });

type Plot = { jenisNib: string; hasilValidasi: string; nib: string; x: string; y: string; screenshot: { url: string } };
function renderBerita(p: NonNullable<Rec>, plot: Plot, petugas: string, nipPetugas: string, koordinator: string, nipKoordinator: string) {
  return buatBeritaAcara({
    nomorBerkas: p.nomorBerkas || String(p.nomorPermohonan ?? ''),
    namaPemohon: p.namaPemohon ?? '',
    namaKuasa: p.namaNotaris ?? '',
    wilayah: p.wilayah ?? '',
    nipPetugas,
    jenisHak: p.jenisHak ?? '',
    nomorHak: p.nomorHak ?? '',
    kecamatan: p.kecamatan ?? '',
    desa: p.desaKelurahan ?? '',
    jenisNib: plot.jenisNib,
    nib: plot.nib,
    x: plot.x,
    y: plot.y,
    screenshotUrl: plot.screenshot.url,
    hasilValidasi: plot.hasilValidasi,
    petugas,
    koordinator,
    nipKoordinator,
  });
}

export const tandaiTerkirim = publicFn({ method: 'POST', description: 'Petugas menandai hasil sudah dikirim ke pemohon dan menghapus berkas unggahan pemohon' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const { r, p } = await muatDenganAkses(data.id);
    if (!(r.koordinator || (r.petugasId && ids(p.petugasPemetaan).includes(r.petugasId))) || p.status !== 'Selesai') {
      throw new ZiteError('FORBIDDEN', 'Hanya petugas pemetaan berkas ini setelah selesai');
    }
    if (!p.uploadSu?.length && !p.uploadKoordinat?.length) return;
    await Promise.all([
      zite.permohonanPlotting.update({ id: p.id, record: { uploadSu: [], uploadKoordinat: [] } }),
      zite.riwayatPermohonan.create({ record: { status: 'Dikirim ke Pemohon', permohonan: [p.id], catatan: 'Hasil dikirim via WhatsApp; berkas unggahan pemohon dihapus otomatis', oleh: r.nama } }),
    ]);
  });
