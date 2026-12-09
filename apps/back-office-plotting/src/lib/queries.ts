import { useSuspenseQuery } from '@tanstack/react-query';
import { queryOptions } from '@tanstack/react-query';
import { ambilPeran, daftarPermohonan, detailPermohonan } from './bo.functions';

export const peranQuery = queryOptions({ queryKey: ['peran'], queryFn: () => ambilPeran() });
export const daftarQuery = queryOptions({ queryKey: ['permohonanPlotting', 'list'], queryFn: () => daftarPermohonan() });
export const detailQuery = (id: string) =>
  queryOptions({ queryKey: ['permohonanPlotting', 'detail', id], queryFn: () => detailPermohonan({ data: { id } }) });

export const labelPeran = (p: { koordinator: boolean; petugasId: string | null }) =>
  [p.koordinator && 'Koordinator', p.petugasId && 'Petugas Pemetaan'].filter(Boolean).join(' & ') || 'Belum terdaftar';

/** Peran staf yang login — halaman di bawah _app selalu sudah login. */
export function usePeran() {
  const { data } = useSuspenseQuery(peranQuery);
  if (!data) throw new Error('Sesi berakhir, silakan login kembali');
  return data;
}
