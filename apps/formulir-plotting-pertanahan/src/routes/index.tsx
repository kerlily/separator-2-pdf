import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { WaInput } from '../components/WaInput';
import { Shell } from '../components/Shell';
import { FileField, type UploadedFile } from '../components/FileField';
import { kirimPermohonan, statusLayanan } from '../lib/permohonan.functions';
import { JENIS_HAK, KEPERLUAN, WILAYAH, desaDi, title } from '../lib/wilayah';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'Formulir Plotting — Kantor Pertanahan Kabupaten Batang' }] }),
  component: Page,
});

const empty = {
  namaPemohon: '', namaNotaris: '', nomorWa: '', wilayah: '', kecamatan: '', kodeDesa: '',
  jenisHak: '', nomorHak: '', nomorSu: '', tahunSu: '', keperluan: '',
  uploadSu: [] as UploadedFile[], uploadKoordinat: [] as UploadedFile[],
};
type Form = typeof empty;

function validate(f: Form) {
  const e: Partial<Record<keyof Form, string>> = {};
  if (!f.namaPemohon.trim()) e.namaPemohon = 'Wajib diisi';
  if (!f.namaNotaris.trim()) e.namaNotaris = 'Wajib diisi';
  if (!/^8\d{7,11}$/.test(f.nomorWa)) e.nomorWa = 'Nomor WA tidak valid — awali dengan 8, tanpa 0 (contoh: 81234567890)';
  if (!f.wilayah) e.wilayah = 'Pilih wilayah';
  if (!f.kecamatan) e.kecamatan = 'Pilih kecamatan';
  if (!f.kodeDesa) e.kodeDesa = 'Pilih desa/kelurahan';
  if (!f.jenisHak) e.jenisHak = 'Pilih jenis hak';
  if (!/^\d{5}$/.test(f.nomorHak)) e.nomorHak = 'Harus 5 angka (contoh: 00123)';
  if (!/^\d{5}$/.test(f.nomorSu)) e.nomorSu = 'Harus 5 angka (contoh: 00456)';
  if (!/^\d{4}$/.test(f.tahunSu) || +f.tahunSu < 1900 || +f.tahunSu > new Date().getFullYear()) e.tahunSu = 'Tahun 4 angka yang valid';
  if (!f.keperluan) e.keperluan = 'Pilih keperluan';
  if (!f.uploadSu.length) e.uploadSu = 'Unggah berkas SU';
  if (!f.uploadKoordinat.length) e.uploadKoordinat = 'Unggah berkas koordinat';
  return e;
}

function Page() {
  const [f, setF] = useState<Form>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [done, setDone] = useState<string | undefined>(undefined);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF(p => ({ ...p, [k]: v }));
    setErrors(p => ({ ...p, [k]: undefined }));
  };

  const layanan = useQuery({ queryKey: ['layanan'], queryFn: () => statusLayanan(), refetchInterval: 60_000 });
  const kirim = useMutation({
    mutationFn: () => kirimPermohonan({ data: { ...f, nomorWa: `+62${f.nomorWa}` } }),
    onSuccess: r => { setDone(r.nomorBerkas); window.scrollTo({ top: 0 }); },
    onError: err => toast.error(err.message || 'Gagal mengirim permohonan', { duration: 20000 }),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(f);
    setErrors(errs);
    if (Object.keys(errs).length) return toast.error('Periksa kembali isian yang ditandai');
    kirim.mutate();
  };

  if (done !== undefined) return <Success nomor={done} onReset={() => { setF(empty); setDone(undefined); }} />;

  if (layanan.data && !layanan.data.buka) return <Tutup alasan={layanan.data.alasan} />;

  const digits = (k: 'nomorHak' | 'nomorSu' | 'tahunSu', n: number) => (
    <Input inputMode="numeric" maxLength={n} placeholder={'0'.repeat(n)} value={f[k]} onChange={e => set(k, e.target.value.replace(/\D/g, '').slice(0, n))} />
  );

  return (
    <Shell>
      <form onSubmit={submit} className="space-y-6" noValidate>
        <Section title="Data Pemohon">
          <Field label="Nama Pemohon" error={errors.namaPemohon}><Input value={f.namaPemohon} onChange={e => set('namaPemohon', e.target.value)} placeholder="Nama lengkap pemohon" /></Field>
          <Field label="Nama Kuasa" error={errors.namaNotaris}><Input value={f.namaNotaris} onChange={e => set('namaNotaris', e.target.value)} placeholder="Nama kuasa" /></Field>
          <Field label="Nomor WA" error={errors.nomorWa} full><WaInput value={f.nomorWa} onChange={v => set('nomorWa', v)} /></Field>
        </Section>

        <Section title="Lokasi Tanah">
          <Field label="Wilayah" error={errors.wilayah} full>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(WILAYAH).map(([w, kecs]) => (
                <button type="button" key={w} onClick={() => { setF(p => ({ ...p, wilayah: w, kecamatan: '', kodeDesa: '' })); setErrors(p => ({ ...p, wilayah: undefined })); }}
                  className={`rounded-lg border p-3 text-left transition ${f.wilayah === w ? 'border-primary bg-primary/5 ring-2 ring-primary/30' : 'bg-card hover:border-primary/50'}`}>
                  <div className="text-sm font-semibold">{w}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{kecs.map(title).join(', ')}</div>
                </button>
              ))}
            </div>
          </Field>
          <Field label="Kecamatan" error={errors.kecamatan}>
            <Select key={f.wilayah} value={f.kecamatan} onValueChange={v => { setF(p => ({ ...p, kecamatan: v, kodeDesa: '' })); setErrors(p => ({ ...p, kecamatan: undefined })); }} disabled={!f.wilayah}>
              <SelectTrigger><SelectValue placeholder={f.wilayah ? 'Pilih kecamatan' : 'Pilih wilayah dulu'} /></SelectTrigger>
              <SelectContent>{(WILAYAH[f.wilayah] ?? []).map(k => <SelectItem key={k} value={k}>{title(k)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Desa/Kelurahan" error={errors.kodeDesa}>
            <Select key={f.kecamatan} value={f.kodeDesa} onValueChange={v => set('kodeDesa', v)} disabled={!f.kecamatan}>
              <SelectTrigger><SelectValue placeholder={f.kecamatan ? 'Pilih desa/kelurahan' : 'Pilih kecamatan dulu'} /></SelectTrigger>
              <SelectContent>{desaDi(f.kecamatan).map(([kode, , d]) => <SelectItem key={kode} value={kode}>{title(d)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        </Section>

        <Section title="Data Hak & Surat Ukur">
          <Field label="Jenis Hak" error={errors.jenisHak}><Pick value={f.jenisHak} options={JENIS_HAK} onChange={v => set('jenisHak', v)} placeholder="Pilih jenis hak" /></Field>
          <Field label="Nomor Hak (5 angka)" error={errors.nomorHak}>{digits('nomorHak', 5)}</Field>
          <Field label="Nomor SU (5 angka)" error={errors.nomorSu}>{digits('nomorSu', 5)}</Field>
          <Field label="Tahun SU (4 angka)" error={errors.tahunSu}>{digits('tahunSu', 4)}</Field>
          <Field label="Keperluan" error={errors.keperluan} full><Pick value={f.keperluan} options={KEPERLUAN} onChange={v => set('keperluan', v)} placeholder="Pilih keperluan" /></Field>
        </Section>

        <Section title="Berkas">
          <Field label="Upload SU" error={errors.uploadSu}><FileField value={f.uploadSu} onChange={v => set('uploadSu', v)} accept=".pdf,image/*" /></Field>
          <Field label="Upload Koordinat" error={errors.uploadKoordinat}><FileField value={f.uploadKoordinat} onChange={v => set('uploadKoordinat', v)} /></Field>
        </Section>

        <Button type="submit" size="lg" className="w-full" disabled={kirim.isPending}>
          {kirim.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Kirim Permohonan
        </Button>
      </form>
    </Shell>
  );
}

function Pick({ value, options, onChange, placeholder }: { value: string; options: string[]; onChange: (v: string) => void; placeholder: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>{options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 text-base font-bold text-primary">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({ label, error, full, children }: { label: string; error?: string; full?: boolean; children: React.ReactNode }) {
  return (
    <div className={`space-y-1.5 ${full ? 'sm:col-span-2' : ''}`}>
      <Label className="text-sm font-semibold">{label} <span className="text-destructive">*</span></Label>
      {children}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

function Success({ nomor, onReset }: { nomor: string; onReset: () => void }) {
  return (
    <Shell>
      <div className="rounded-xl border bg-card p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
        <h2 className="mt-4 text-xl font-bold">Permohonan terkirim</h2>
        <p className="mt-4 text-sm text-muted-foreground">Nomor berkas permohonan Anda</p>
        <p className="mt-1 rounded-lg bg-secondary px-4 py-3 font-mono text-2xl font-extrabold tracking-wider text-primary">{nomor}</p>
        <p className="mt-2 text-sm text-muted-foreground">Petugas kami akan memproses permohonan plotting dan menghubungi Anda melalui WhatsApp.</p>
        <p className="mt-2 text-sm text-muted-foreground">Simpan nomor berkas ini untuk melacak berkas Anda.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild><Link to="/lacak" search={{ nomor }}>Lacak berkas</Link></Button>
          <Button variant="outline" onClick={onReset}>Isi permohonan baru</Button>
        </div>
      </div>
    </Shell>
  );
}

function Tutup({ alasan }: { alasan: string }) {
  return (
    <Shell>
      <div className="rounded-xl border bg-card p-8 text-center shadow-sm">
        <Clock className="mx-auto h-12 w-12 text-primary" />
        <h2 className="mt-4 text-xl font-bold">Penerimaan berkas sedang tutup</h2>
        <p className="mt-2 text-sm text-muted-foreground">{alasan}</p>
        <p className="mt-4 rounded-lg bg-secondary px-4 py-3 text-sm">Jadwal penerimaan: <b>Senin – Jumat, 08.00 – 15.00 WIB</b> (kecuali hari libur)</p>
        <p className="mt-4 text-sm text-muted-foreground">Pengecekan berkas tetap bisa dilakukan kapan saja.</p>
        <Button asChild className="mt-4"><Link to="/lacak">Lacak berkas</Link></Button>
      </div>
    </Shell>
  );
}
