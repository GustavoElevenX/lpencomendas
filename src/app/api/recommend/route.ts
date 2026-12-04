import { z } from 'zod';
import { recommend } from '@/lib/recommendation';
import { readCatalog, readSettings } from '@/server/repository';
import { publicCatalog } from '@/server/public-data';
import { assertOrigin, bodyJson, errorResponse, rateLimit } from '@/server/security';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    await rateLimit(request, 'recommend', 60);
    const input = z
      .object({
        guests: z.number().int().positive().max(10000),
        preferences: z.array(z.string().max(80)).max(200).default([]),
        alternative: z.number().int().min(0).max(10000).default(0),
      })
      .strict()
      .parse(await bodyJson(request));
    const [c, s] = await Promise.all([readCatalog(), readSettings()]);
    return Response.json(
      recommend(
        publicCatalog(c),
        input.guests,
        s.consumptionMl,
        s.maxGuests,
        s.priorityFlavors,
        input.preferences,
        input.alternative,
      ),
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
