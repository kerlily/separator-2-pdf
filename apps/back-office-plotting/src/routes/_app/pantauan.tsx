import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Skeleton } from '@project/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@project/components/ui/table';
import { Layout } from '../../components/Layout';
import { daftarQuery, labelPeran, peranQuery, usePeran } from '../../lib/queries';
import type { Permohonan } from '../../lib/bo.functions';

export const Route = createFileRoute('/_app/pantauan')({
  head: () => ({ meta: [{ title: 'Pantauan Tunggakan' }] }),
  loader: ({ context }) => Promise.all([context.queryClient.query(peranQuery), context.queryClient.query(daftarQuery)]),
  pendingComponent: () => <div className="mx-auto max-w-6xl space-y-3 p-6"><Skeleton className="h-24" /><Skeleton className="h-72" /></div>,
  component: Pantauan,
});

const KOLOM = ['Baru', 'Dikerjakan', 'Perbaikan', 'Diperiksa Koordinator'] as const;
const WARNA = ['hsl(var(--chart-2))', 'hsl(var(--chart-4))', 'hsl(var(--destructive))', 'hsl(var(--chart-3))'];
type Baris = { nama: string; total: number; selesai: number } & Record<(typeof KOLOM)[number], number>;

function rekap(list: Permohonan[], kunci: (p: Permohonan) => string, awal: string[] = []) {
  const m = new Map<string, Baris>();
  const ambil = (k: string) => m.get(k) ?? m.set(k, { nama: k, total: 0, selesai: 0, Baru: 0, Dikerjakan: 0, Perbaikan: 0, 'Diperiksa Koordinator': 0 }).get(k)!;
  awal.forEach(ambil);
  for (const p of list) {
    const b = ambil(kunci(p));
    if (p.status === 'Selesai') b.selesai++;
    else { b.total++; b[p.status as (typeof KOLOM)[number]]++; }
  }
  return [...m.values()];
}

function Pantauan() {
  const peran = usePeran();
  const { data: list } = useSuspenseQuery(daftarQuery);
  const wilayah = useMemo(() => rekap(list, p => p.wilayah || '-', [1, 2, 3, 4, 5, 6].map(n => `Wilayah ${n}`)).sort((a, b) => a.nama.localeCompare(b.nama)), [list]);
  const petugas = useMemo(() => rekap(list, p => p.petugas || 'Belum ditugaskan', peran.semuaPetugas.filter(x => x.aktif && x.nama).map(x => x.nama)).sort((a, b) => b.total - a.total), [list, peran]);

  if (!peran.koordinator) {
    return <Layout nama={peran.nama} peran={labelPeran(peran)}><p className="text-center text-muted-foreground">Halaman ini khusus koordinator. <Link to="/" className="text-primary underline">Kembali</Link></p></Layout>;
  }
  const tunggakan = list.filter(p => p.status !== 'Selesai').length;

  return (
    <Layout nama={peran.nama} peran={labelPeran(peran)} koordinator>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total tunggakan" v={tunggakan} utama />
        <Stat label="Belum dikerjakan" v={list.filter(p => p.status === 'Baru').length} />
        <Stat label="Menunggu diperiksa" v={list.filter(p => p.status === 'Diperiksa Koordinator').length} />
        <Stat label="Selesai" v={list.filter(p => p.status === 'Selesai').length} />
      </div>
      <Rekap judul="Tunggakan per Wilayah" data={wilayah} />
      <div className="h-5" />
      <Rekap judul="Tunggakan per Petugas Pemetaan" data={petugas} />
    </Layout>
  );
}

const Stat = ({ label, v, utama }: { label: string; v: number; utama?: boolean }) => (
  <div className={`rounded-xl border p-4 ${utama ? 'bg-primary text-primary-foreground' : 'bg-card'}`}>
    <p className="text-3xl font-extrabold">{v}</p><p className="text-xs opacity-80">{label}</p>
  </div>
);

function Rekap({ judul, data }: { judul: string; data: Baris[] }) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="mb-4 font-bold text-primary">{judul}</h2>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="nama" fontSize={11} interval={0} />
            <YAxis allowDecimals={false} fontSize={11} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {KOLOM.map((k, i) => <Bar key={k} dataKey={k} stackId="a" fill={WARNA[i]} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 overflow-x-auto">
        <Table>
          <TableHeader><TableRow><TableHead>Nama</TableHead>{KOLOM.map(k => <TableHead key={k} className="text-right">{k}</TableHead>)}<TableHead className="text-right font-bold">Tunggakan</TableHead><TableHead className="text-right">Selesai</TableHead></TableRow></TableHeader>
          <TableBody>
            {data.map(b => (
              <TableRow key={b.nama}>
                <TableCell className="font-medium">{b.nama}</TableCell>
                {KOLOM.map(k => <TableCell key={k} className="text-right">{b[k]}</TableCell>)}
                <TableCell className="text-right font-bold">{b.total}</TableCell>
                <TableCell className="text-right text-muted-foreground">{b.selesai}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
