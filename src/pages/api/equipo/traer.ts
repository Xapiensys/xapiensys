import type { APIRoute } from 'astro';
import { z } from 'zod';
import { readBrand } from '@/lib/equipo/marca';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { clientIp, fail, hashIp, json, log, readJson } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rateLimit';
import { fetchPublic, imageInfo, RemoteError } from '@/lib/server/remote';

export const prerender = false;

const remote = z
  .string()
  .trim()
  .min(4)
  .max(1500)
  .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
  .pipe(z.url({ protocol: /^https?$/ }));

/** Facebook, Instagram y TikTok muestran un muro de ingreso: no hay nada que leer ahí. */
const walled = /(^|\.)(facebook\.com|fb\.com|instagram\.com|tiktok\.com)$/i;

const errorOf = (error: unknown) => {
  if (error instanceof RemoteError) return fail(error.code, 422);
  log('equipo.traer', error);
  return fail('sin_respuesta', 502);
};

/** Lee la marca de la página del negocio: datos, color, logo y fotos candidatas. */
export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = z.object({ url: remote }).safeParse(await readJson(request).catch(() => null));
  if (!body.success) return fail('url', 422);
  if (walled.test(new URL(body.data.url).hostname)) return fail('red_social', 422);
  if (!(await rateLimit(`${await hashIp(clientIp(request))}:traer`, 120, 3_600_000)))
    return fail('limite', 429);
  try {
    const page = await fetchPublic(body.data.url, {
      maxBytes: 3_000_000,
      accept: /text\/html|application\/xhtml/,
    });
    const charset = /charset=["']?(iso-8859-1|windows-1252|latin1)/i.test(
      page.type + page.body.toString('latin1', 0, 2048),
    )
      ? 'latin1'
      : 'utf8';
    return json({
      ok: true,
      url: page.url,
      brand: readBrand(page.body.toString(charset), page.url),
    });
  } catch (error) {
    return errorOf(error);
  }
};

/**
 * Pasa una imagen pública al navegador del equipo, que la reduce y la sube a la demo. Los SVG se
 * entregan aislados y como descarga: sirven para dibujarse en un canvas, nunca para abrirse aquí.
 */
export const GET: APIRoute = async ({ cookies, url, request }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  if (request.headers.get('sec-fetch-site') === 'cross-site') return fail('forbidden', 403);
  const target = remote.safeParse(url.searchParams.get('u') ?? '');
  if (!target.success) return fail('url', 422);
  try {
    const { body, type } = await fetchPublic(target.data, {
      maxBytes: 4_000_000,
      accept: /^image\//,
    });
    const info = imageInfo(body);
    const svg = !info && /svg/.test(type) && /<svg[\s>]/i.test(body.toString('utf8', 0, 4000));
    if (!info && !svg) return fail('tipo', 422);
    return new Response(new Uint8Array(body), {
      headers: {
        'content-type': info?.mime ?? 'image/svg+xml',
        'content-disposition': 'attachment',
        'content-security-policy': "default-src 'none'; sandbox",
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, max-age=600',
      },
    });
  } catch (error) {
    return errorOf(error);
  }
};
