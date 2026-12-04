import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { assertOrigin, errorResponse, HttpError, requireAdmin } from '@/server/security';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    await requireAdmin();
    if (Number(request.headers.get('content-length')) > 6 * 1024 * 1024)
      throw new HttpError(413, 'Imagem muito grande. Use até 5 MB.');
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File) || file.size > 5 * 1024 * 1024)
      throw new Error('Selecione uma imagem de até 5 MB.');
    const buffer = Buffer.from(await file.arrayBuffer());
    let ext = '';
    if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ext = 'png';
    else if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) ext = 'jpg';
    else if (
      buffer.subarray(0, 4).toString() === 'RIFF' &&
      buffer.subarray(8, 12).toString() === 'WEBP'
    )
      ext = 'webp';
    if (!ext) throw new Error('Use uma fotografia PNG, JPG ou WebP.');
    const name = `uploads/${randomUUID()}.${ext}`;
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false },
      });
      const { error } = await client.storage
        .from(process.env.SUPABASE_STORAGE_BUCKET || 'mix-assets')
        .upload(name, buffer, { contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}` });
      if (error)
        throw new Error('Não foi possível enviar a fotografia ao Storage. Verifique o bucket.');
    } else {
      if (process.env.NODE_ENV === 'production')
        throw new Error('Configure o Storage para guardar imagens em produção.');
      const target = resolve('public/assets/uploads');
      await mkdir(target, { recursive: true });
      await writeFile(resolve(target, name.split('/')[1]), buffer);
    }
    return Response.json({ path: `/assets/${name}` }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
