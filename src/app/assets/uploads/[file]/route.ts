export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[0-9a-f-]+\.(png|jpg|webp)$/.test(file) || !process.env.SUPABASE_URL)
    return new Response(null, { status: 404 });
  const base = process.env.SUPABASE_URL;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'mix-assets';
  const result = await fetch(
    `${base}/storage/v1/object/public/${encodeURIComponent(bucket)}/uploads/${file}`,
    { cache: 'force-cache' },
  );
  if (!result.ok) return new Response(null, { status: 404 });
  return new Response(result.body, {
    headers: {
      'Content-Type': result.headers.get('content-type') || 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
