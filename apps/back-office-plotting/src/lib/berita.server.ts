import { ZitePdf } from 'zitejs/pdf';
import { LOGO_BPN } from './logo.server';

const esc = (s: unknown) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export type DataBerita = {
  nomorBerkas: string;
  namaPemohon: string;
  namaKuasa: string;
  wilayah: string;
  nipPetugas: string;
  jenisHak: string;
  nomorHak: string;
  kecamatan: string;
  desa: string;
  jenisNib: string;
  nib: string;
  x: string;
  y: string;
  screenshotUrl: string;
  hasilValidasi: string;
  petugas: string;
  koordinator: string;
  nipKoordinator: string;
};

export async function buatBeritaAcara(d: DataBerita) {
  const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  const baris = [
    ['Nama Pemohon', d.namaPemohon],
    ['Nama Kuasa', d.namaKuasa],
    ['Nomor Hak', `${d.jenisHak} No. ${d.nomorHak}`],
    ['Kecamatan', d.kecamatan],
    ['Desa/Kelurahan', d.desa],
    [d.jenisNib, d.nib],
    ['Koordinat', `X=${d.x}    Y=${d.y}`],
  ]
    .map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>:</td><td style="white-space:pre">${esc(v)}</td></tr>`)
    .join('');

  const html = `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  @page { size: a4; margin: 8mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Times New Roman', Times, serif; color: #000; font-size: 11pt; margin: 0; }
  .frame { border: 1px solid #000; height: 280mm; display: flex; flex-direction: column; }
  .top { padding: 6px 10px; border-bottom: 1px solid #000; font-size: 10pt; position: relative; }
  .top .cek { position: absolute; right: 10px; bottom: 6px; }
  .kop { display: flex; align-items: center; padding: 8px 14px; border-bottom: 1px solid #000; }
  .kop img { width: 64px; height: 64px; }
  .kop .t { flex: 1; text-align: center; font-size: 13pt; line-height: 1.2; }
  .kop .a { font-size: 8pt; margin-top: 4px; }
  h1 { text-align: center; font-size: 13pt; font-weight: normal; margin: 8px 0 6px; }
  table.d { margin: 0 auto; border-collapse: collapse; font-size: 11pt; }
  table.d td { padding: 1px 6px; vertical-align: top; }
  table.d td.k { width: 120px; }
  .peta { margin: 6px auto 0; width: 120mm; height: 120mm; border: 1px solid #000; padding: 3px; display: flex; }
  .peta { position: relative; }
  .cap { position: absolute; right: -10mm; top: 10mm; transform: rotate(-12deg); border: 4px double; border-radius: 8px; padding: 6px 14px; font-family: Arial, sans-serif; font-weight: 900; font-size: 30pt; letter-spacing: 2px; background: rgba(255,255,255,.75); }
  .cap.v { color: #1d4ed8; border-color: #1d4ed8; }
  .cap.p { color: #dc2626; border-color: #dc2626; font-size: 22pt; }
  .validasi { text-align: center; margin-top: 6px; font-size: 11pt; }
  .peta > div { border: 1px solid #000; flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .peta img { width: 100%; height: 100%; object-fit: contain; display: block; }
  .ttd { margin-top: auto; display: flex; justify-content: space-between; padding: 10px 24px 14px; font-family: Arial, sans-serif; font-size: 10pt; }
  .ttd .kol { width: 46%; text-align: center; }
  .ruang { height: 50px; }
  .nama { font-weight: bold; }
  .garis { border-top: 1px solid #000; margin: 2px auto 0; width: 80%; padding-top: 2px; }
</style></head>
<body><div class="frame">
  <div class="top">Dasar Pelaksanaan : Surat Kepala Kantor Wilayah BPN Propinsi Jawa Tengah<br/>Nomor : 1977.1/5-33.200/X/2014<br/>Tanggal : 24-10-2014
    <span class="cek">Nomor Berkas Plotting : <b>${esc(d.nomorBerkas)}</b></span></div>
  <div class="kop"><img src="${LOGO_BPN}" />
    <div class="t">KEMENTERIAN AGRARIA DAN TATA RUANG<br/>BADAN PERTANAHAN NASIONAL<br/>KANTOR PERTANAHAN KABUPATEN BATANG<br/>PROVINSI JAWA TENGAH
      <div class="a">Jalan Dr .Sutomo Nomor 20 Batang 51215 Telepon/Fax (0285) 391357 www.kab-batang.bpn.go.id</div></div></div>
  <h1>BERITA ACARA PLOTTING DAN VALIDASI BIDANG TANAH</h1>
  <table class="d">${baris}</table>
  <div class="peta"><div><img src="${esc(d.screenshotUrl)}" /></div>
    ${d.hasilValidasi === 'Penataan Batas' ? '<span class="cap p">PENATAAN BATAS</span>' : '<span class="cap v">VALID</span>'}</div>
  <div class="validasi">Hasil Validasi : <b>${esc(d.hasilValidasi)}</b></div>
  <div class="ttd">
    <div class="kol"><br/><br/><br/><b>Petugas Pemetaan ( Ploting )</b><div class="ruang"></div><div class="nama">${esc(d.petugas)}</div><div class="garis">NIP. ${esc(d.nipPetugas)}</div></div>
    <div class="kol">Batang, ${tanggal}<br/>MENGETAHUI<br/>A.n Kepala Seksi ${esc(d.wilayah)}<br/>Koordinator Pengukuran dan Pemetaan ${esc(d.wilayah)}<div class="ruang"></div>
      <div>${esc(d.koordinator || '..............................')}</div><div class="garis">NIP. ${esc(d.nipKoordinator || '')}</div></div>
  </div>
</div></body></html>`;

  const { url, filename } = await ZitePdf.renderHtml({
    html,
    filename: `Berita-Acara-${d.nomorBerkas.replace(/\//g, '-')}.pdf`,
  });
  return { url, filename };
}
