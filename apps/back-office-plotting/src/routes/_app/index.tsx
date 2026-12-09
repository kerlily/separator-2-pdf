import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Search, ShieldAlert } from 'lucide-react';
import { Input } from '@project/components/ui/input';
import { Button } from '@project/components/ui/button';
import { Skeleton } from '@project/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@project/components/ui/table';
import { Layout, StatusBadge, fmtTgl } from '../../components/Layout';
import { daftarQuery, labelPeran, peranQuery, usePeran } from '../../lib/queries';

export const Route = createFileRoute('/_app/')({
  ssr: 'data-only',
  head: () => ({ meta: [{ title: 'Back Office Plotting' }] }),
  loader: ({ context }) => Promise.all([context.queryClient.query(peranQuery), context.queryClient.query(daftarQuery)]),
  pendingComponent: () => <div className="mx-auto max-w-6xl space-y-3 p-6">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-12" />)}</div>,
  component: Beranda,
});

const TAB = ['Semua', 'Baru', 'Dikerjakan', 'Perbaikan', 'Diperiksa Koordinator', 'Selesai'];
const PER = 20;

function Beranda() {
  const peran = usePeran();
  const { data: list } = useSuspenseQuery(daftarQuery);
  const [tab, setTab] = useState(peran.koordinator ? 'Diperiksa Koordinator' : 'Semua');
  const [q, setQ] = useState('');
  const [hal, setHal] = useState(0);

  const hasil = useMemo(() => {
    const s = q.toLowerCase();
    return list.filter(p => (tab === 'Semua' || p.status === tab) &&
      (!s || [p.nomorBerkas, p.namaPemohon, p.namaNotaris, p.desa, p.kecamatan, p.nomorHak, p.petugas].join(' ').toLowerCase().includes(s)));
  }, [list, tab, q]);
  const hitung = (t: string) => (t === 'Semua' ? list.length : list.filter(p => p.status === t).length);

  if (!peran.koordinator && !peran.petugasId) {
    return (
      <Layout nama={peran.nama} peran="Belum terdaftar">
        <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">Akun Anda belum terdaftar</p>
          <p className="mt-1 text-sm text-muted-foreground">Minta admin menambahkan email Anda ke tabel Koordinator atau Petugas Pemetaan.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout nama={peran.nama} peran={labelPeran(peran)} koordinator={peran.koordinator}>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {TAB.slice(1).map(t => (
          <button key={t} onClick={() => { setTab(t); setHal(0); }} className={`rounded-xl border bg-card p-3 text-left transition ${tab === t ? 'ring-2 ring-primary' : 'hover:border-primary/50'}`}>
            <p className="text-2xl font-extrabold">{hitung(t)}</p>
            <p className="text-xs text-muted-foreground">{t}</p>
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {TAB.map(t => <Button key={t} size="sm" variant={tab === t ? 'default' : 'ghost'} onClick={() => { setTab(t); setHal(0); }}>{t} ({hitung(t)})</Button>)}
        </div>
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Cari nomor berkas, nama, desa…" value={q} onChange={e => { setQ(e.target.value); setHal(0); }} />
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>No. Berkas</TableHead><TableHead>Pemohon</TableHead><TableHead>Lokasi</TableHead><TableHead>Hak</TableHead><TableHead>Petugas</TableHead><TableHead>Masuk</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>
            {hasil.slice(hal * PER, hal * PER + PER).map(p => (
              <TableRow key={p.id} className="cursor-pointer">
                <TableCell className="font-bold"><Link to="/permohonan/$id" params={{ id: p.id }} className="whitespace-nowrap font-mono hover:underline">{p.nomorBerkas}</Link></TableCell>
                <TableCell><Link to="/permohonan/$id" params={{ id: p.id }} className="block"><p className="font-medium">{p.namaPemohon}</p><p className="text-xs text-muted-foreground">{p.namaNotaris}</p></Link></TableCell>
                <TableCell className="text-sm">{p.desa}<p className="text-xs text-muted-foreground">{p.kecamatan} · {p.wilayah}</p></TableCell>
                <TableCell className="text-sm">{p.jenisHak}<p className="text-xs text-muted-foreground">No. {p.nomorHak} · {p.keperluan}</p></TableCell>
                <TableCell className="text-sm">{p.petugas || <span className="text-destructive">Belum ada</span>}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">{fmtTgl(p.tanggal)}</TableCell>
                <TableCell><StatusBadge s={p.status} /></TableCell>
              </TableRow>
            ))}
            {!hasil.length && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">Tidak ada permohonan</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      {hasil.length > PER && (
        <div className="mt-3 flex items-center justify-end gap-2 text-sm">
          <Button size="sm" variant="outline" disabled={hal === 0} onClick={() => setHal(hal - 1)}>Sebelumnya</Button>
          <span>{hal + 1} / {Math.ceil(hasil.length / PER)}</span>
          <Button size="sm" variant="outline" disabled={(hal + 1) * PER >= hasil.length} onClick={() => setHal(hal + 1)}>Berikutnya</Button>
        </div>
      )}
    </Layout>
  );
}
