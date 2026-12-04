import { readCatalog, readSettings } from '@/server/repository';
import { publicCatalog, publicSettings } from '@/server/public-data';
import { OrderBuilder } from '@/components/order-builder';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Monte sua encomenda', robots: { index: false, follow: false } };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [c, s, p] = await Promise.all([readCatalog(), readSettings(), searchParams]);
  const initial = Object.fromEntries(
    Object.entries(p).filter(([, v]) => typeof v === 'string'),
  ) as Record<string, string>;
  return <OrderBuilder catalog={publicCatalog(c)} settings={publicSettings(s)} initial={initial} />;
}
