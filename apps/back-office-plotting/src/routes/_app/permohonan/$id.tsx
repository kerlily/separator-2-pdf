import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, FileText, Loader2, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Skeleton } from '@project/components/ui/skeleton';
import { Textarea } from '@project/components/ui/textarea';
import { Input } from '@project/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Layout, StatusBadge, fmtTgl } from '../../../components/Layout';
import { FileField, type UploadedFile } from '../../../components/FileField';
import { aksiPermohonan, tandaiTerkirim, type Permohonan } from '../../../lib/bo.functions';
import { detailQuery, labelPeran, peranQuery, usePeran } from '../../../lib/queries';

export const Route = createFileRoute('/_app/permohonan/$id')({
  ssr: 'data-only',
  loader: async ({ context, params }) => {
    const [, d] = await Promise.all([context.queryClient.query(peranQuery), context.queryClient.query(detailQuery(params.id)).catch(() => null)]);
    if (!d) throw notFound();
  },
  head: () => ({ meta: [{ title: 'Detail Permohonan' }] }),
  pendingComponent: () => <div className="mx-auto max-w-6xl space-y-3 p-6"><Skeleton className="h-10 w-64" /><Skeleton className="h-64" /></div>,
  notFoundComponent: () => <div className="p-10 text-center">Permohonan tidak ditemukan. <Link to="/" className="text-primary underline">Kembali</Link></div>,
  component: Detail,
});

function Detail() {
  const { id } = Route.useParams();
  const peran = usePeran();
  const { data } = useSuspenseQuery(detailQuery(id));
  const p = data.permohonan;
  const wa = p.nomorWa.replace(/\D/g, '');

  return (
    <Layout nama={peran.nama} peran={labelPeran(peran)} koordinator={peran.koordinator}>
      <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Kembali ke daftar</Link>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold"><span className="font-mono">{p.nomorBerkas}</span></h1>
        <StatusBadge s={p.status} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Kartu judul="Data Permohonan">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Item k="Nama Pemohon" v={p.namaPemohon} />
              <Item k="Nama Kuasa" v={p.namaNotaris} />
              <div><dt className="text-xs text-muted-foreground">Nomor WA</dt><dd className="font-medium"><a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline"><MessageCircle className="h-3.5 w-3.5" />{p.nomorWa}</a></dd></div>
              <Item k="Lokasi" v={`${p.desa}, Kec. ${p.kecamatan} (${p.wilayah})`} />
              <Item k="Kode Wilayah" v={p.kodeWilayah} />
              <Item k="Jenis Hak" v={`${p.jenisHak} No. ${p.nomorHak}`} />
              <Item k="Surat Ukur" v={`No. ${p.nomorSu} / ${p.tahunSu}`} />
              <Item k="Keperluan" v={p.keperluan} />
              <Item k="Petugas Pemetaan" v={p.petugas || 'Belum ada'} />
              <Item k="Tanggal Masuk" v={fmtTgl(p.tanggal)} />
              {p.nib && <Item k={p.jenisNib} v={p.nib} />}
              {p.x && <Item k="Koordinat" v={`X=${p.x}  Y=${p.y}`} />}
              {p.hasilValidasi && <Item k="Hasil Validasi" v={p.hasilValidasi} />}
            </dl>
          </Kartu>
          <Kartu judul="Berkas">
            <div className="grid gap-4 sm:grid-cols-3">
              <Berkas judul="Surat Ukur" files={p.uploadSu} />
              <Berkas judul="Koordinat" files={p.uploadKoordinat} />
              <Berkas judul="Berita Acara Plotting" files={p.beritaAcara} />
            </div>
          </Kartu>
        </div>
        <div className="space-y-5">
          <Aksi p={p} peran={peran} />
          <Kartu judul="Riwayat">
            <ol className="space-y-3 border-l-2 pl-4">
              {data.riwayat.map(r => (
                <li key={r.id} className="text-sm">
                  <div className="flex items-center gap-2"><StatusBadge s={r.status} /></div>
                  <p className="mt-1 text-xs text-muted-foreground">{fmtTgl(r.waktu)} · {r.oleh}</p>
                  {r.catatan && <p className="mt-1 rounded-md bg-muted p-2 text-xs">{r.catatan}</p>}
                </li>
              ))}
            </ol>
          </Kartu>
        </div>
      </div>
    </Layout>
  );
}

const Kartu = ({ judul, children }: { judul: string; children: React.ReactNode }) => (
  <section className="rounded-xl border bg-card p-5 shadow-sm"><h2 className="mb-3 font-bold text-primary">{judul}</h2>{children}</section>
);
const Item = ({ k, v }: { k: string; v: string }) => (<div><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium">{v || '-'}</dd></div>);
const Berkas = ({ judul, files }: { judul: string; files: UploadedFile[] }) => (
  <div>
    <p className="mb-1 text-xs text-muted-foreground">{judul}</p>
    {files.length ? files.map(f => <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 truncate text-sm text-primary hover:underline"><FileText className="h-4 w-4 shrink-0" /><span className="truncate">{f.filename}</span></a>) : <p className="text-sm text-muted-foreground">-</p>}
  </div>
);

const HASIL = ['Valid Tekstual dan Spasial', 'Penataan Batas', 'Tidak Dapat Diproses (Koordinat Salah)', 'Tumpang Tindih'] as const;
type Hasil = (typeof HASIL)[number];
const LABEL: Record<Hasil, string> = { 'Valid Tekstual dan Spasial': 'VALID', 'Penataan Batas': 'PENATAAN BATAS', 'Tidak Dapat Diproses (Koordinat Salah)': 'KOORDINAT SALAH', 'Tumpang Tindih': 'TUMPANG TINDIH' };
const perluPdf = (h: string) => h === 'Valid Tekstual dan Spasial' || h === 'Penataan Batas';

type Peran = { koordinator: boolean; petugasId: string | null; semuaPetugas: { id: string; nama: string; wilayah: string; aktif: boolean }[] };

function Aksi({ p, peran }: { p: Permohonan; peran: Peran }) {
  const qc = useQueryClient();
  const [catatan, setCatatan] = useState('');
  const [plot, setPlot] = useState({ hasilValidasi: (p.hasilValidasi || 'Valid Tekstual dan Spasial') as Hasil, jenisNib: p.jenisNib as 'NIB' | 'NIBEL', nib: p.nib, x: p.x, y: p.y });
  const [shot, setShot] = useState<UploadedFile[]>(p.screenshot);
  const panjangNib = plot.jenisNib === 'NIB' ? 5 : 9;
  const pdf = perluPdf(plot.hasilValidasi);
  const plotValid = !pdf || plot.nib.length === panjangNib && /^-?\d+(\.\d+)?$/.test(plot.x) && /^-?\d+(\.\d+)?$/.test(plot.y) && shot.length === 1;
  const m = useMutation({
    mutationFn: (v: { aksi: 'mulai' | 'serahkan' | 'perbaikan' | 'selesai' | 'tugaskan'; petugasId?: string }) =>
      aksiPermohonan({ data: { id: p.id, aksi: v.aksi, catatan, petugasId: v.petugasId, plot: v.aksi === 'serahkan' ? { ...plot, screenshot: pdf ? shot[0] : undefined } : undefined } }),
    onSuccess: () => { setCatatan(''); toast.success('Berhasil diperbarui'); return qc.invalidateQueries({ queryKey: ['permohonanPlotting'] }); },
    onError: e => toast.error(e.message),
  });
  const terkirim = useMutation({
    mutationFn: () => tandaiTerkirim({ data: { id: p.id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['permohonanPlotting'] }),
    onError: e => toast.error(e.message),
  });
  const milikSaya = peran.koordinator || (!!peran.petugasId && p.petugasId === peran.petugasId);
  const busy = m.isPending;
  const spin = busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />;
  const bagian: React.ReactNode[] = [];

  if (milikSaya && (p.status === 'Baru' || p.status === 'Perbaikan')) {
    bagian.push(
      <div key="mulai" className="space-y-2">
        {p.status === 'Perbaikan' && p.catatan && <p className="rounded-md bg-red-50 p-3 text-sm text-red-800"><b>Catatan perbaikan:</b> {p.catatan}</p>}
        <Button className="w-full" disabled={busy} onClick={() => m.mutate({ aksi: 'mulai' })}>{spin}{p.status === 'Perbaikan' ? 'Kerjakan perbaikan' : 'Mulai kerjakan'}</Button>
      </div>,
    );
  }
  if (milikSaya && p.status === 'Dikerjakan') {
    bagian.push(
      <div key="serah" className="space-y-2">
        <p className="text-sm font-medium">Data Berita Acara</p>
        <p className="text-xs text-muted-foreground">Hasil Validasi</p>
        <div className="grid grid-cols-2 gap-2">
          {HASIL.map(v => (
            <button type="button" key={v} onClick={() => setPlot({ ...plot, hasilValidasi: v })}
              className={`rounded-md border-2 px-2 py-2 text-xs font-bold ${plot.hasilValidasi === v ? (v === 'Valid Tekstual dan Spasial' ? 'border-blue-700 bg-blue-50 text-blue-800' : 'border-red-600 bg-red-50 text-red-700') : 'text-muted-foreground'}`}>
              {LABEL[v]}<span className="block font-normal">{v}</span>
            </button>
          ))}
        </div>
        {pdf ? (<>
        <div className="grid grid-cols-[110px_1fr] gap-2">
          <Select value={plot.jenisNib} onValueChange={v => setPlot({ ...plot, jenisNib: v as 'NIB' | 'NIBEL', nib: plot.nib.slice(0, v === 'NIB' ? 5 : 9) })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="NIB">NIB</SelectItem><SelectItem value="NIBEL">NIBEL</SelectItem></SelectContent>
          </Select>
          <Input inputMode="numeric" placeholder={`${panjangNib} angka`} value={plot.nib} onChange={e => setPlot({ ...plot, nib: e.target.value.replace(/\D/g, '').slice(0, panjangNib) })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input inputMode="decimal" placeholder="X (contoh 249193.6241)" value={plot.x} onChange={e => setPlot({ ...plot, x: e.target.value.replace(/[^\d.-]/g, '') })} />
          <Input inputMode="decimal" placeholder="Y (contoh 729303.8641)" value={plot.y} onChange={e => setPlot({ ...plot, y: e.target.value.replace(/[^\d.-]/g, '') })} />
        </div>
        <p className="text-xs text-muted-foreground">Screenshot hasil plotting dari GeoKKP</p>
        <FileField value={shot} onChange={setShot} accept="image/*" />
        {shot[0] && <img src={shot[0].url} alt="Screenshot" className="max-h-48 w-full rounded-md border object-contain" />}
        </>) : <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900">Hasil ini hanya berupa pemberitahuan ke pemohon — tidak dibuat Berita Acara PDF. Tulis keterangan di catatan bila perlu.</p>}
        <Textarea placeholder="Catatan untuk koordinator (opsional)" value={catatan} onChange={e => setCatatan(e.target.value)} />
        <Button className="w-full" disabled={busy || !plotValid} onClick={() => m.mutate({ aksi: 'serahkan' })}>{spin}{pdf ? 'Buat Berita Acara & serahkan' : 'Serahkan ke koordinator'}</Button>
      </div>,
    );
  }
  if (peran.koordinator && p.status === 'Diperiksa Koordinator') {
    bagian.push(
      <div key="periksa" className="space-y-2">
        <Textarea placeholder="Catatan (wajib untuk perbaikan)" value={catatan} onChange={e => setCatatan(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" disabled={busy || !catatan.trim()} onClick={() => m.mutate({ aksi: 'perbaikan' })}>Minta perbaikan</Button>
          <Button disabled={busy || (perluPdf(p.hasilValidasi) && !p.beritaAcara.length)} onClick={() => m.mutate({ aksi: 'selesai' })}>{spin}Setujui</Button>
        </div>
        <p className="text-xs text-muted-foreground">"Setujui" menandai selesai; petugas pemetaan kemudian mengirim hasilnya ke pemohon lewat WhatsApp.</p>
      </div>,
    );
  }
  if (peran.koordinator && p.status !== 'Selesai') {
    bagian.push(
      <div key="tugas" className="space-y-1.5 border-t pt-3">
        <p className="text-xs text-muted-foreground">Tugaskan ke petugas lain</p>
        <Select value={p.petugasId ?? undefined} onValueChange={v => m.mutate({ aksi: 'tugaskan', petugasId: v })} disabled={busy}>
          <SelectTrigger><SelectValue placeholder="Pilih petugas" /></SelectTrigger>
          <SelectContent>{peran.semuaPetugas.filter(x => x.aktif && x.nama).map(x => <SelectItem key={x.id} value={x.id}>{x.nama} ({x.wilayah})</SelectItem>)}</SelectContent>
        </Select>
      </div>,
    );
  }

  if (p.status === 'Selesai' && milikSaya && (p.beritaAcara[0] || !perluPdf(p.hasilValidasi))) {
    const pesan = !perluPdf(p.hasilValidasi) ? [
      `Yth. Bapak/Ibu ${p.namaPemohon},`,
      ``,
      `Permohonan plotting dengan nomor berkas *${p.nomorBerkas}* (${p.jenisHak} No. ${p.nomorHak}, ${p.desa}, Kec. ${p.kecamatan}) *TIDAK DAPAT DIPROSES* dengan hasil pemeriksaan: *${p.hasilValidasi}*.`,
      ...(p.catatan ? [``, `Keterangan: ${p.catatan}`] : []),
      ``,
      `Silakan periksa kembali data Anda atau hubungi Kantor Pertanahan Kabupaten Batang.`,
      ``,
      `Terima kasih.`,
    ].join('\n') : [
      `Yth. Bapak/Ibu ${p.namaPemohon},`,
      ``,
      `Permohonan plotting dengan nomor berkas *${p.nomorBerkas}* (${p.jenisHak} No. ${p.nomorHak}, ${p.desa}, Kec. ${p.kecamatan}) telah *SELESAI*.`,
      ``,
      `Berita Acara Plotting dapat diunduh di:`,
      p.beritaAcara[0]?.url ?? '',
      ``,
      `Silakan cetak PDF tersebut dan bawa ke Kantor Pertanahan Kabupaten Batang untuk ditandatangani petugas dan dicap.`,
      ``,
      `Terima kasih.`,
    ].join('\n');
    bagian.push(
      <div key="wa" className="space-y-2">
        <p className="text-sm text-muted-foreground">{perluPdf(p.hasilValidasi) ? 'Permohonan selesai. Kirim Berita Acara ke pemohon melalui WhatsApp.' : 'Kirim pemberitahuan hasil ke pemohon melalui WhatsApp.'}</p>
        <Button asChild className="w-full bg-[#25D366] text-white hover:bg-[#1ebe5b]">
          <a href={`https://wa.me/${p.nomorWa.replace(/\D/g, '')}?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noreferrer" onClick={() => terkirim.mutate()}>{perluPdf(p.hasilValidasi) ? 'Kirim PDF via WhatsApp' : 'Kirim pemberitahuan via WhatsApp'}</a>
        </Button>
      </div>,
    );
  }

  return (
    <section className="rounded-xl border-2 border-primary/30 bg-card p-5 shadow-sm">
      <h2 className="mb-3 font-bold text-primary">Tindakan</h2>
      {bagian.length ? <div className="space-y-3">{bagian}</div> : <p className="text-sm text-muted-foreground">{p.status === 'Selesai' ? 'Permohonan sudah selesai dan dikirim ke pemohon.' : 'Menunggu tindakan dari pihak lain.'}</p>}
    </section>
  );
}
