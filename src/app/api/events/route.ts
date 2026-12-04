import { randomUUID } from 'node:crypto';
import { publicEventSchema } from '@/server/validation';
import { cleanAttribution } from '@/lib/analytics';
import { init, insertEvent } from '@/server/repository';
import { transaction } from '@/server/database';
import { assertOrigin, bodyJson, errorResponse, rateLimit } from '@/server/security';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    await rateLimit(request, 'events', 200);
    const event = publicEventSchema.parse(await bodyJson(request));
    await init();
    await transaction((c) =>
      insertEvent(c, {
        ...event,
        at: new Date().toISOString(),
        orderId: null,
        attribution: cleanAttribution(event.attribution),
      }),
    );
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
