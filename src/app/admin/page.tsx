import { redirect } from 'next/navigation';
import { adminSession } from '@/server/security';
import { AdminApp } from '@/components/admin-app';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Central da equipe', robots: { index: false, follow: false } };
export default async function Page() {
  if (!(await adminSession())) redirect('/admin/login');
  return <AdminApp />;
}
