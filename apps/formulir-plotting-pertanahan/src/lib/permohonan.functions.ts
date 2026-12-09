import { z } from 'zod';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { syncKeLuar } from './sync.server';
import { cekLayanan } from './jadwal.server';

export const statusLayanan = publicFn({ method: 'GET', description: 'Apakah formulir sedang menerima berkas (jam & hari layanan)' }).handler(() => cekLayanan());
import { WILAYAH, JENIS_HAK, KEPERLUAN, findDesa } from './wilayah';

const fileUrl = z.object({ url: z.string().url(), filename: z.string() });

export const kirimPermohonan = publicFn({
  method: 'POST',
  description: 'Menyimpan permohonan plotting dan menunjuk petugas pemetaan secara acak',
})
  .validator(
    z.object({
      namaPemohon: z.string().trim().min(1).max(200),
      namaNotaris: z.string().trim().min(1).max(200),
      nomorWa: z.string().regex(/^\+628\d{7,11}$/, { error: 'Nomor WA tidak valid' }),
      wilayah: z.string(),
      kodeDesa: z.string(),
      jenisHak: z.enum(JENIS_HAK as [string, ...string[]]),
      nomorHak: z.string().regex(/^\d{5}$/),
      nomorSu: z.string().regex(/^\d{5}$/),
      tahunSu: z.string().regex(/^\d{4}$/),
      keperluan: z.enum(KEPERLUAN as [string, ...string[]]),
      uploadSu: z.array(fileUrl).length(1),
      uploadKoordinat: z.array(fileUrl).length(1),
    }),
  )
  .handler(async ({ data }) => {
    const layanan = await cekLayanan();
    if (!layanan.buka) throw new ZiteError('FORBIDDEN', layanan.alasan);
    const desa = findDesa(data.kodeDesa);
    if (!desa || !WILAYAH[data.wilayah]?.includes(desa[1])) {
      throw new ZiteError('BAD_REQUEST', 'Lokasi tanah tidak sesuai dengan wilayah yang dipilih');
    }
    const { records: petugas } = await zite.petugasPemetaan.findAll({
      filters: { wilayah: data.wilayah, aktif: true },
      limit: 100,
    });
    const terpilih = petugas.length ? petugas[Math.floor(Math.random() * petugas.length)] : null;
    const { records: sama } = await zite.permohonanPlotting.findAll({
      filters: { jenisHak: data.jenisHak, nomorHak: data.nomorHak, kecamatan: desa[1], desaKelurahan: desa[2] },
      limit: 50,
    });
    const aktif = sama.find(r => r.status !== 'Selesai');
    if (aktif) {
      throw new ZiteError(
        'CONFLICT',
        `Plotting untuk ${data.jenisHak} No. ${data.nomorHak} di ${desa[2]}, Kec. ${desa[1]} belum selesai dengan nomor berkas ${aktif.nomorBerkas || '#' + (aktif.nomorPermohonan ?? '')}. Silakan hubungi petugas ${aktif.wilayah ?? 'wilayah'} yang bersangkutan.`,
      );
    }
    const tahun = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta', year: 'numeric' }));
    const { records: terakhir } = await zite.permohonanPlotting.findAll({
      filters: { tahunBerkas: tahun },
      sort: [{ field: 'nomorUrut', direction: 'desc' }],
      limit: 1,
    });
    const urut = (terakhir[0]?.nomorUrut ?? 0) + 1;
    const nomorBerkas = `PLOT/${String(urut).padStart(5, '0')}/${tahun}`;
    const rec = await zite.permohonanPlotting.create({
      record: {
        nomorBerkas,
        nomorUrut: urut,
        tahunBerkas: tahun,
        namaPemohon: data.namaPemohon,
        namaNotaris: data.namaNotaris,
        nomorWa: data.nomorWa,
        wilayah: data.wilayah,
        kecamatan: desa[1],
        desaKelurahan: desa[2],
        kodeWilayah: desa[0],
        jenisHak: data.jenisHak,
        nomorHak: data.nomorHak,
        nomorSu: data.nomorSu,
        tahunSu: data.tahunSu,
        keperluan: data.keperluan,
        uploadSu: data.uploadSu,
        uploadKoordinat: data.uploadKoordinat,
        status: 'Baru',
        ...(terpilih ? { petugasPemetaan: [terpilih.id] } : {}),
      },
    });
    await zite.riwayatPermohonan.create({ record: { status: 'Baru', permohonan: [rec.id], catatan: 'Permohonan diterima', oleh: 'Pemohon' } });
    await syncKeLuar({
      id: rec.id,
      nomor_permohonan: rec.nomorPermohonan ?? null,
      nomor_berkas: nomorBerkas,
      nama_pemohon: data.namaPemohon,
      nama_notaris: data.namaNotaris,
      nomor_wa: data.nomorWa,
      wilayah: data.wilayah,
      kecamatan: desa[1],
      desa_kelurahan: desa[2],
      kode_wilayah: desa[0],
      jenis_hak: data.jenisHak,
      nomor_hak: data.nomorHak,
      nomor_su: data.nomorSu,
      tahun_su: data.tahunSu,
      keperluan: data.keperluan,
      upload_su: data.uploadSu[0].url,
      upload_koordinat: data.uploadKoordinat[0].url,
      petugas_pemetaan: terpilih?.namaPetugas ?? null,
      tanggal_masuk: new Date().toISOString(),
    });
    return { nomorBerkas };
  });

const LANGKAH: Record<string, string> = {
  Baru: 'Permohonan diterima',
  Dikerjakan: 'Sedang dikerjakan petugas pemetaan',
  'Diperiksa Koordinator': 'Sedang diperiksa koordinator',
  Perbaikan: 'Sedang dalam perbaikan',
  Selesai: 'Selesai — hasil plotting dikirim ke pemohon',
};

export const lacakPermohonan = publicFn({
  method: 'GET',
  description: 'Pemohon melacak status permohonan dengan nomor berkas',
})
  .validator(z.object({ nomorBerkas: z.string().trim().toUpperCase().regex(/^PLOT\/\d{5}\/\d{4}$/) }))
  .handler(async ({ data }) => {
    const { records } = await zite.permohonanPlotting.findAll({ filters: { nomorBerkas: data.nomorBerkas }, limit: 1 });
    const p = records[0];
    if (!p) return null;
    const { records: riwayat } = await zite.riwayatPermohonan.findAll({ filters: { permohonan: p.id }, limit: 200 });
    return {
      nomorBerkas: p.nomorBerkas ?? '',
      namaPemohon: p.namaPemohon ?? '',
      lokasi: `${p.desaKelurahan ?? ''}, Kec. ${p.kecamatan ?? ''}`,
      jenisHak: p.jenisHak ?? '',
      nomorHak: p.nomorHak ?? '',
      keperluan: p.keperluan ?? '',
      status: p.status ?? 'Baru',
      hasil: p.status === 'Selesai' ? (p.hasilPlotting ?? []).map(a => ({ url: a.url, filename: a.filename })) : [],
      riwayat: riwayat
        .sort((a, b) => (a.waktu ?? '').localeCompare(b.waktu ?? ''))
        .map(r => ({ status: r.status ?? '', label: LANGKAH[r.status ?? ''] ?? r.status ?? '', waktu: r.waktu ?? '', catatan: r.status === 'Selesai' ? (r.catatan ?? '') : '' })),
    };
  });
