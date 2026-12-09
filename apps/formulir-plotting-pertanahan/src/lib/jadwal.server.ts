import { zite } from 'zitejs/db';

export type StatusLayanan = { buka: true } | { buka: false; alasan: string };

/** Penerimaan berkas: Senin–Jumat, 08.00–15.00 WIB, kecuali hari libur. */
export async function cekLayanan(): Promise<StatusLayanan> {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map(p => [p.type, p.value]),
  );
  if (parts.weekday === 'Sat' || parts.weekday === 'Sun') return { buka: false, alasan: 'Penerimaan berkas plotting hanya pada hari Senin sampai Jumat.' };
  const tanggal = `${parts.year}-${parts.month}-${parts.day}`;
  const { records } = await zite.hariLibur.findAll({ filters: { tanggal }, limit: 1 });
  if (records[0]) return { buka: false, alasan: `Hari ini libur${records[0].keterangan ? ` (${records[0].keterangan})` : ''}. Tidak ada penerimaan berkas plotting.` };
  const menit = Number(parts.hour) * 60 + Number(parts.minute);
  if (menit < 8 * 60 || menit >= 15 * 60) return { buka: false, alasan: 'Penerimaan berkas plotting hanya pukul 08.00 – 15.00 WIB.' };
  return { buka: true };
}
