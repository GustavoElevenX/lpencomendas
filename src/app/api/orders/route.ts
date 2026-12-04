import { orderSchema } from '@/server/validation';
import { submitOrder, publicReceipt } from '@/server/orders';
import { readSettings } from '@/server/repository';
import { assertOrigin, bodyJson, errorResponse, rateLimit } from '@/server/security';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    await rateLimit(request, 'submit', 10);
    const input = orderSchema.parse(await bodyJson(request));
    const order = await submitOrder(input);
    return Response.json(publicReceipt(order, await readSettings()), {
      status: 201,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
