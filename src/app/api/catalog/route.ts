import { readCatalog, readSettings } from '@/server/repository';
import { publicCatalog, publicSettings } from '@/server/public-data';
export const dynamic = 'force-dynamic';
export async function GET() {
  const [catalog, settings] = await Promise.all([readCatalog(), readSettings()]);
  return Response.json(
    { catalog: publicCatalog(catalog), settings: publicSettings(settings) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
