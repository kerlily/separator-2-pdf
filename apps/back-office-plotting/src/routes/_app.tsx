import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { peranQuery } from '../lib/queries';

export const Route = createFileRoute('/_app')({
  ssr: 'data-only',
  beforeLoad: async ({ context, location }) => {
    const peran = await context.queryClient.query(peranQuery);
    if (!peran) throw redirect({ to: '/login' });
    if (peran.perluGantiPassword && location.pathname !== '/password') throw redirect({ to: '/password' });
  },
  component: Outlet,
});
