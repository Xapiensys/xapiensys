import type { APIRoute } from 'astro';
import { photoByKey } from '@/lib/server/photos';
import { log } from '@/lib/server/http';

export const prerender = false;

/**
 * Sirve una foto por su clave aleatoria (no adivinable). Pública para que la demo /p/[token] y el
 * pitch sin sesión vigente la muestren; inmutable, así que se cachea en el navegador y en la CDN.
 */
export const GET: APIRoute = async ({ params }) => {
  try {
    const row = await photoByKey(params.key ?? '');
    if (!row) return new Response('No encontrada', { status: 404 });
    return new Response(Buffer.from(row.data, 'base64'), {
      headers: {
        'content-type': row.mime,
        'cache-control': 'public, max-age=31536000, immutable',
        'x-robots-tag': 'noindex',
      },
    });
  } catch (error) {
    log('equipo.foto', error);
    return new Response('Error', { status: 503 });
  }
};
