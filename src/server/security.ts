import 'server-only';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import { transaction } from './database';
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
export function verifyPassword(password: string, encoded: string) {
  try {
    const [salt, hash] = encoded.split(':');
    const expected = Buffer.from(hash, 'hex');
    const actual = scryptSync(password, salt, 64);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32)
    throw new HttpError(503, 'Configure SESSION_SECRET e o acesso administrativo no servidor.');
  return s;
}
function signature(body: string) {
  return createHmac('sha256', secret()).update(body).digest('base64url');
}
export function signSession(data: { actor: string; exp: number; accessToken?: string }) {
  const b = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${b}.${signature(b)}`;
}
export function verifySession(token: string) {
  try {
    const [b, s] = token.split('.');
    const a = Buffer.from(s || '');
    const v = Buffer.from(signature(b));
    if (a.length !== v.length || !timingSafeEqual(a, v)) return null;
    const data = JSON.parse(Buffer.from(b, 'base64url').toString());
    if (typeof data.actor !== 'string' || data.exp < Date.now()) return null;
    return data as { actor: string; exp: number; accessToken?: string };
  } catch {
    return null;
  }
}
export async function adminSession() {
  const token = (await cookies()).get('mix_admin')?.value;
  const data = token ? verifySession(token) : null;
  if (!data) return null;
  if (data.accessToken) {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return null;
    const supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
    const { data: user, error } = await supa.auth.getUser(data.accessToken);
    if (error || user.user?.app_metadata.role !== 'admin') return null;
  }
  return data;
}
export async function requireAdmin() {
  const s = await adminSession();
  if (!s) throw new HttpError(401, 'Entre na administração para continuar.');
  return s;
}
export async function login(password: string, email: string) {
  secret();
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && email) {
    const supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
    const { data, error } = await supa.auth.signInWithPassword({ email, password });
    if (error || data.user?.app_metadata.role !== 'admin' || !data.session)
      throw new HttpError(401, 'Credenciais inválidas.');
    return signSession({
      actor: data.user.id,
      exp: Date.now() + Math.min(data.session.expires_in, 3600) * 1000,
      accessToken: data.session.access_token,
    });
  }
  if (!process.env.ADMIN_PASSWORD_HASH)
    throw new HttpError(503, 'Acesso ainda não configurado. Consulte as instruções de instalação.');
  if (!verifyPassword(password, process.env.ADMIN_PASSWORD_HASH))
    throw new HttpError(401, 'Credenciais inválidas.');
  return signSession({ actor: 'administrador-local', exp: Date.now() + 8 * 3600000 });
}
export function assertOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const expected = new URL(request.url);
  let allowed =
    !!origin && (origin === expected.origin || origin === process.env.NEXT_PUBLIC_SITE_URL);
  // Next dev can expose a localhost request URL while the browser uses a loopback IP.
  // Keep this equivalence local to development and require the same port and protocol.
  if (!allowed && origin && process.env.NODE_ENV === 'development') {
    try {
      const source = new URL(origin);
      const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);
      allowed =
        source.origin === origin &&
        loopback.has(source.hostname) &&
        loopback.has(expected.hostname) &&
        source.port === expected.port &&
        source.protocol === expected.protocol;
    } catch {}
  }
  if (!allowed) throw new HttpError(403, 'Origem não autorizada.');
}
export async function rateLimit(request: Request, scope: string, limit = 30, windowMs = 60000) {
  // Trust only the hosting platform header in production; local callers share one bucket.
  const ip = process.env.VERCEL
    ? request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
    : 'local';
  const id = createHmac('sha256', process.env.SESSION_SECRET || 'local-rate-limit')
    .update(`${scope}:${ip}`)
    .digest('hex');
  await transaction(async (c) => {
    const now = new Date();
    const previous = (await c.query('SELECT * FROM rate_limits WHERE id=?', [id]))[0];
    if (previous && previous.expires_at > now.toISOString() && previous.hits >= limit)
      throw new HttpError(429, 'Muitas tentativas. Aguarde um minuto e tente novamente.');
    const expired = !previous || previous.expires_at <= now.toISOString();
    await c.query(
      'INSERT INTO rate_limits(id,expires_at,hits) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET expires_at=excluded.expires_at,hits=excluded.hits',
      [
        id,
        expired ? new Date(now.getTime() + windowMs).toISOString() : previous.expires_at,
        expired ? 1 : previous.hits + 1,
      ],
    );
    await c.query('DELETE FROM rate_limits WHERE expires_at<?', [
      new Date(now.getTime() - 86400000).toISOString(),
    ]);
  });
}
export async function bodyJson(request: Request, max = 65536) {
  if (Number(request.headers.get('content-length')) > max)
    throw new HttpError(413, 'Solicitação muito grande.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'Dados inválidos.');
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > max) {
      await reader.cancel();
      throw new HttpError(413, 'Solicitação muito grande.');
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'Dados inválidos.');
  }
}
export function errorResponse(e: unknown) {
  const infrastructure =
    !!(e && typeof e === 'object' && 'code' in e) ||
    (e instanceof Error && /DATABASE_URL|database|connection|fetch failed/i.test(e.message));
  const status = e instanceof HttpError ? e.status : infrastructure ? 503 : 400;
  return Response.json(
    {
      error: infrastructure
        ? 'O serviço está temporariamente indisponível. Tente novamente em instantes.'
        : e instanceof Error && e.name !== 'ZodError'
          ? e.message
          : 'Confira os campos informados.',
    },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}
