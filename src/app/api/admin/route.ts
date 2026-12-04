import { z } from 'zod';
import { statuses } from '@/lib/types';
import { catalogSchema, settingsSchema } from '@/server/validation';
import {
  readCatalog,
  readOrders,
  readSettings,
  saveCatalog,
  saveSettings,
} from '@/server/repository';
import { assertOrigin, bodyJson, errorResponse, rateLimit, requireAdmin } from '@/server/security';
import { updateOrder } from '@/server/orders';
import { readEvents } from '@/server/repository';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    await requireAdmin();
    const [catalog, settings, orders, events] = await Promise.all([
      readCatalog(),
      readSettings(),
      readOrders(),
      readEvents(),
    ]);
    return Response.json(
      { catalog, settings, orders, events },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const session = await requireAdmin();
    await rateLimit(request, 'admin', 100);
    const body = await bodyJson(request, 1024 * 1024);
    if (body.action === 'settings') {
      await saveSettings(settingsSchema.parse(body.settings), session.actor);
    } else if (body.action === 'catalog') {
      await saveCatalog(catalogSchema.parse(body.catalog), session.actor);
    } else if (body.action === 'order') {
      const patch = z
        .object({
          id: z.string().uuid(),
          status: z.enum(statuses).optional(),
          adjustedCents: z.number().int().min(0).max(100000000).nullable().optional(),
          internalNotes: z.string().trim().max(4000).optional(),
          approveQuote: z.boolean().optional(),
        })
        .strict()
        .parse(body.patch);
      const { id, ...data } = patch;
      await updateOrder(id, data, session.actor);
    } else throw new Error('Ação inválida.');
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
