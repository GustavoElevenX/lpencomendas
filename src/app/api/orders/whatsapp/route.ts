import { z } from 'zod';
import { trackWhatsapp, verifyReceipt } from '@/server/orders';
import { assertOrigin, bodyJson, errorResponse, HttpError, rateLimit } from '@/server/security';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    await rateLimit(request, 'whatsapp', 20);
    const { receipt } = z
      .object({ receipt: z.string().max(1000) })
      .strict()
      .parse(await bodyJson(request));
    const id = verifyReceipt(receipt);
    if (!id)
      throw new HttpError(
        401,
        'Comprovante expirado. Consulte a equipe com o código da solicitação.',
      );
    return Response.json(
      { url: await trackWhatsapp(id) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
