import { conversionStatus, dispatchConversions } from '@/server/conversions';
import { assertOrigin, errorResponse, requireAdmin, rateLimit } from '@/server/security';
export async function GET() {
  try {
    await requireAdmin();
    return Response.json(await conversionStatus(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const admin = await requireAdmin();
    await rateLimit(request, 'conversions', 5);
    return Response.json(await dispatchConversions(admin.actor), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
