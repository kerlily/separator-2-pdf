import { createFileRoute, redirect, useRouter } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ClipboardList, Loader2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { masuk } from '../lib/bo.functions';
import { peranQuery } from '../lib/queries';

export const Route = createFileRoute('/login')({
  ssr: 'data-only',
  head: () => ({ meta: [{ title: 'Login — Back Office Plotting' }] }),
  beforeLoad: async ({ context }) => {
    if (await context.queryClient.query(peranQuery)) throw redirect({ to: '/' });
  },
  component: Login,
});

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const qc = useQueryClient();
  const router = useRouter();
  const m = useMutation({
    mutationFn: () => masuk({ data: { email, password } }),
    onSuccess: async r => {
      qc.clear();
      await router.navigate({ to: r.perluGantiPassword ? '/password' : '/' });
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <form onSubmit={e => { e.preventDefault(); m.mutate(); }} className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-7 shadow-lg">
        <div className="text-center">
          <div className="mx-auto mb-3 w-fit rounded-xl bg-primary p-3 text-primary-foreground"><ClipboardList className="h-6 w-6" /></div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Kantah Kab. Batang</p>
          <h1 className="text-xl font-extrabold">Back Office Plotting</h1>
        </div>
        <div className="space-y-1.5"><Label>Email</Label><Input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <div className="space-y-1.5"><Label>Password</Label><Input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></div>
        {m.isError && <p className="text-sm text-destructive">{m.error.message}</p>}
        <Button type="submit" className="w-full" disabled={m.isPending}>{m.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Masuk</Button>
        <p className="text-center text-xs text-muted-foreground">Akun dibuat oleh superadmin. Lupa password? Hubungi superadmin.</p>
      </form>
    </div>
  );
}
