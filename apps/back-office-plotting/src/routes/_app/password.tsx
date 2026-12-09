import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Layout } from '../../components/Layout';
import { ubahPassword } from '../../lib/bo.functions';
import { labelPeran, usePeran } from '../../lib/queries';

export const Route = createFileRoute('/_app/password')({
  head: () => ({ meta: [{ title: 'Ganti Password' }] }),
  component: GantiPassword,
});

function GantiPassword() {
  const peran = usePeran();
  const [lama, setLama] = useState('');
  const [baru, setBaru] = useState('');
  const [ulang, setUlang] = useState('');
  const qc = useQueryClient();
  const router = useRouter();
  const salah = baru.length > 0 && baru.length < 8 ? 'Minimal 8 karakter' : ulang && ulang !== baru ? 'Konfirmasi tidak sama' : '';
  const m = useMutation({
    mutationFn: () => ubahPassword({ data: { lama, baru } }),
    onSuccess: async () => {
      toast.success('Password berhasil diganti');
      await qc.invalidateQueries({ queryKey: ['peran'] });
      router.navigate({ to: '/' });
    },
    onError: e => toast.error(e.message),
  });

  return (
    <Layout nama={peran.nama} peran={labelPeran(peran)} koordinator={peran.koordinator}>
      <form onSubmit={e => { e.preventDefault(); if (!salah && ulang) m.mutate(); }} className="mx-auto max-w-md space-y-4 rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="text-lg font-bold">Ganti Password</h1>
        {peran.perluGantiPassword && <p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">Anda masih memakai password awal dari superadmin. Silakan buat password Anda sendiri sebelum melanjutkan.</p>}
        <div className="space-y-1.5"><Label>Password saat ini</Label><Input type="password" autoComplete="current-password" value={lama} onChange={e => setLama(e.target.value)} required /></div>
        <div className="space-y-1.5"><Label>Password baru</Label><Input type="password" autoComplete="new-password" value={baru} onChange={e => setBaru(e.target.value)} required /></div>
        <div className="space-y-1.5"><Label>Ulangi password baru</Label><Input type="password" autoComplete="new-password" value={ulang} onChange={e => setUlang(e.target.value)} required /></div>
        {salah && <p className="text-sm text-destructive">{salah}</p>}
        <Button type="submit" className="w-full" disabled={m.isPending || !!salah || !ulang}>{m.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Simpan password</Button>
      </form>
    </Layout>
  );
}
