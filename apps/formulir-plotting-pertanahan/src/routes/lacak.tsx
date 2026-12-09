import { createFileRoute } from '@tanstack/react-router';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Check, Download, Loader2, Search } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Shell } from '../components/Shell';
import { z } from 'zod';
import { useEffect } from 'react';
import { lacakPermohonan } from '../lib/permohonan.functions';

export const Route = createFileRoute('/lacak')({
  head: () => ({ meta: [{ title: 'Lacak Berkas — Formulir Plotting' }] }),
  validateSearch: z.object({ nomor: z.string().optional() }),
  component: Lacak,
});

type Hasil = NonNullable<Awaited<ReturnType<typeof lacakPermohonan>>>;
const TAHAP = ['Baru', 'Dikerjakan', 'Diperiksa Koordinator', 'Selesai'];
const NAMA_TAHAP: Record<string, string> = { Baru: 'Diterima', Dikerjakan: 'Dikerjakan', 'Diperiksa Koordinator': 'Diperiksa', Selesai: 'Selesai' };
const fmt = (s: string) => new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

function Lacak() {
  const { nomor: awal } = Route.useSearch();
  const [nomor, setNomor] = useState(awal ?? '');
  const cari = useMutation({ mutationFn: (n: string) => lacakPermohonan({ data: { nomorBerkas: n } }) });
  const norm = nomor.trim().toUpperCase();
  const valid = /^PLOT\/\d{5}\/\d{4}$/.test(norm);
  useEffect(() => { if (awal && /^PLOT\/\d{5}\/\d{4}$/i.test(awal)) cari.mutate(awal.toUpperCase()); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Shell>
      <form onSubmit={e => { e.preventDefault(); if (valid) cari.mutate(norm); }} className="space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-bold text-primary">Lacak Berkas Permohonan</h2>
        <div className="space-y-1.5">
          <Label>Nomor Berkas</Label>
          <Input value={nomor} onChange={e => setNomor(e.target.value)} placeholder="PLOT/00001/2026" className="font-mono uppercase" />
          <p className="text-xs text-muted-foreground">Nomor berkas diberikan setelah permohonan dikirim.</p>
        </div>
        <Button type="submit" disabled={!valid || cari.isPending} className="w-full sm:w-auto">
          {cari.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />} Lacak
        </Button>
      </form>
      {cari.isError && <p className="mt-4 text-sm text-destructive">Gagal memuat data, silakan coba lagi.</p>}
      {cari.data === null && <p className="mt-6 rounded-lg border bg-card p-4 text-center text-sm text-muted-foreground">Permohonan tidak ditemukan. Periksa kembali nomor berkas Anda.</p>}
      {cari.data && <Detail d={cari.data} />}
    </Shell>
  );
}

function Detail({ d }: { d: Hasil }) {
  const idx = d.status === 'Perbaikan' ? 1 : TAHAP.indexOf(d.status);
  return (
    <div className="mt-6 space-y-4 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted-foreground">Nomor Berkas <span className="font-mono font-bold">{d.nomorBerkas}</span></p>
          <p className="font-bold">{d.namaPemohon}</p>
          <p className="text-sm text-muted-foreground">{d.jenisHak} No. {d.nomorHak} · {d.keperluan} · {d.lokasi}</p>
        </div>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{d.status === 'Perbaikan' ? 'Dikerjakan' : NAMA_TAHAP[d.status]}</span>
      </div>
      <ol className="grid grid-cols-4 gap-2">
        {TAHAP.map((t, i) => (
          <li key={t} className="text-center">
            <div className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${i <= idx ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{i < idx || d.status === 'Selesai' ? <Check className="h-4 w-4" /> : i + 1}</div>
            <p className={`mt-1 text-xs ${i <= idx ? 'font-semibold' : 'text-muted-foreground'}`}>{NAMA_TAHAP[t]}</p>
          </li>
        ))}
      </ol>
      {d.hasil.length > 0 && (
        <div className="rounded-lg bg-secondary p-4">
          <p className="mb-2 text-sm font-semibold">Hasil plotting</p>
          {d.hasil.map(h => <a key={h.url} href={h.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-primary underline"><Download className="h-4 w-4" />{h.filename}</a>)}
        </div>
      )}
      <div>
        <p className="mb-2 text-sm font-semibold">Riwayat</p>
        <ul className="space-y-2 border-l-2 border-border pl-4">
          {d.riwayat.map((r, i) => (
            <li key={i} className="text-sm">
              <p className="font-medium">{r.label}</p>
              <p className="text-xs text-muted-foreground">{fmt(r.waktu)}{r.catatan ? ` · ${r.catatan}` : ''}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
