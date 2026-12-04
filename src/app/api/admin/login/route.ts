import { z } from 'zod';
import { NextResponse } from 'next/server';
import { assertOrigin, bodyJson, errorResponse, login, rateLimit } from '@/server/security';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    await rateLimit(request, 'login', 5);
    const { password, email } = z
      .object({ password: z.string().min(1).max(200), email: z.string().max(200).default('') })
      .strict()
      .parse(await bodyJson(request));
    const token = await login(password, email);
    const response = NextResponse.json({ ok: true });
    response.cookies.set('mix_admin', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 8 * 3600,
    });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (e) {
    return errorResponse(e);
  }
}
export async function DELETE(request: Request) {
  try {
    assertOrigin(request);
    const response = NextResponse.json({ ok: true });
    response.cookies.delete('mix_admin');
    return response;
  } catch (e) {
    return errorResponse(e);
  }
}
