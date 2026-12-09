import { DESA } from './desa';

export const WILAYAH: Record<string, string[]> = {
  'Wilayah 1': ['BANYUPUTIH', 'GRINGSING', 'REBAN'],
  'Wilayah 2': ['BAWANG', 'TERSONO', 'LIMPUNG'],
  'Wilayah 3': ['BLADO', 'TULIS', 'SUBAH'],
  'Wilayah 4': ['BANDAR', 'KANDEMAN'],
  'Wilayah 5': ['WARUNGASEM', 'WONOTUNGGAL'],
  'Wilayah 6': ['BATANG', 'PECALUNGAN'],
};

export const JENIS_HAK = ['Hak Milik', 'Hak Guna Usaha', 'Hak Pakai', 'Hak Guna Bangunan', 'Hak Wakaf', 'Hak Pengelolaan'];
export const KEPERLUAN = ['Jual Beli', 'Hibah', 'Waris', 'Pemecahan', 'Penggabungan', 'Roya', 'Hak Tanggungan', 'Lainnya'];

export const desaDi = (kecamatan: string) => DESA.filter(d => d[1] === kecamatan);
export const findDesa = (kode: string) => DESA.find(d => d[0] === kode);
export const title = (s: string) => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
