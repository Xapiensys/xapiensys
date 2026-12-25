import type { APIRoute } from 'astro';
import { log } from '@/lib/server/http';
import { readMedia } from '@/lib/server/media';

export const prerender = false;

/** Foto de una demo. La clave es aleatoria y el contenido nunca cambia. */
export const GET: APIRoute = async ({ params }) => {
  const row = await readMedia(params.key ?? '').catch((error: unknown) => {
    log('p.foto', error);
    return null;
  });
  if (!row) return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
  return new Response(new Uint8Array(row.data), {
    headers: {
      'content-type': row.mime,
      'cache-control': 'public, max-age=86400, s-maxage=86400',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex',
    },
  });
};
