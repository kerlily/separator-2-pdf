import { Link } from '@tanstack/react-router';
import { ClipboardList, KeyRound, LogOut } from 'lucide-react';
import { keluar } from '../lib/bo.functions';

export const STATUS_WARNA: Record<string, string> = {
  Baru: 'bg-sky-100 text-sky-800',
  Dikerjakan: 'bg-amber-100 text-amber-800',
  'Diperiksa Koordinator': 'bg-violet-100 text-violet-800',
  Perbaikan: 'bg-red-100 text-red-800',
  Selesai: 'bg-emerald-100 text-emerald-800',
  Ditugaskan: 'bg-muted text-muted-foreground',
};

export function StatusBadge({ s }: { s: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_WARNA[s] ?? 'bg-muted'}`}>{s}</span>;
}

export function Layout({ nama, peran, koordinator, children }: { nama: string; peran: string; koordinator?: boolean; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="rounded-lg bg-white/15 p-2"><ClipboardList className="h-5 w-5" /></div>
            <div>
              <p className="text-[11px] uppercase tracking-wider opacity-80">Kantah Kab. Batang</p>
              <p className="font-extrabold leading-tight">Back Office Plotting</p>
            </div>
          </Link>
          <nav className="ml-4 hidden gap-1 text-sm sm:flex">
            <Link to="/" className="rounded-md px-3 py-1.5 opacity-80 hover:bg-white/10" activeProps={{ className: 'bg-white/15 !opacity-100 font-semibold' }} activeOptions={{ exact: true }}>Permohonan</Link>
            {koordinator && <Link to="/pantauan" className="rounded-md px-3 py-1.5 opacity-80 hover:bg-white/10" activeProps={{ className: 'bg-white/15 !opacity-100 font-semibold' }}>Pantauan</Link>}
          </nav>
          <div className="ml-auto text-right text-sm">
            <p className="font-semibold">{nama}</p>
            <p className="text-xs opacity-80">{peran}</p>
          </div>
          <Link to="/password" title="Ganti password" className="rounded-md p-2 hover:bg-white/10"><KeyRound className="h-4 w-4" /></Link>
          <button onClick={async () => { await keluar(); window.location.href = '/login'; }} title="Keluar" className="rounded-md p-2 hover:bg-white/10"><LogOut className="h-4 w-4" /></button>
        </div>
        <div className="mx-auto flex max-w-6xl gap-1 px-4 pb-2 text-sm sm:hidden">
          <Link to="/" className="rounded-md px-3 py-1 opacity-80" activeProps={{ className: 'bg-white/15 !opacity-100' }} activeOptions={{ exact: true }}>Permohonan</Link>
          {koordinator && <Link to="/pantauan" className="rounded-md px-3 py-1 opacity-80" activeProps={{ className: 'bg-white/15 !opacity-100' }}>Pantauan</Link>}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

export const fmtTgl = (s: string) =>
  s ? new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) : '-';
