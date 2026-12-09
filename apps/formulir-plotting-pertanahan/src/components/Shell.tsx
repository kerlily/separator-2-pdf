import { Link } from '@tanstack/react-router';
import { MapPinned } from 'lucide-react';

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-8">
          <div className="rounded-xl bg-white/15 p-2.5"><MapPinned className="h-6 w-6" /></div>
          <div className="flex-1">
            <p className="text-xs font-medium uppercase tracking-wider opacity-80">Kantor Pertanahan Kabupaten Batang</p>
            <h1 className="text-2xl font-extrabold">Formulir Plotting</h1>
          </div>
        </div>
        <nav className="mx-auto flex max-w-2xl gap-1 px-4 pb-3 text-sm">
          <Link to="/" className="rounded-md px-3 py-1.5 opacity-80 hover:bg-white/10" activeProps={{ className: 'bg-white/15 !opacity-100 font-semibold' }} activeOptions={{ exact: true }}>Ajukan Permohonan</Link>
          <Link to="/lacak" className="rounded-md px-3 py-1.5 opacity-80 hover:bg-white/10" activeProps={{ className: 'bg-white/15 !opacity-100 font-semibold' }}>Lacak Berkas</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">{children}</main>
    </div>
  );
}
