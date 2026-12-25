import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { getProspect } from '@/lib/server/equipo';
import { fail, json, log } from '@/lib/server/http';
import { deleteMedia, MAX_IMAGE_BYTES, saveMedia } from '@/lib/server/media';
import { localImage } from '@/lib/pitch/contract';

export const prerender = false;

const post = z.object({
  prospecto: z.coerce.number().int().positive(),
  origen: z.enum(['web', 'subida']).default('subida'),
});

/** Sube una foto ya comprimida por el navegador (cuerpo = bytes de la imagen). */
export const POST: APIRoute = async ({ request, cookies, url }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const q = post.safeParse(Object.fromEntries(url.searchParams));
  if (!q.success) return fail('invalid_input', 422);
  if (Number(request.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES)
    return fail('pesado', 413);
  try {
    if (!(await getProspect(q.data.prospecto))) return fail('not_found', 404);
    const body = Buffer.from(await request.arrayBuffer());
    const photo = await saveMedia(q.data.prospecto, body, q.data.origen);
    if (!photo) return fail('unavailable', 503);
    return typeof photo === 'string' ? fail(photo, 422) : json({ ok: true, photo });
  } catch (error) {
    log('equipo.media', error);
    return fail('unavailable', 503);
  }
};

export const DELETE: APIRoute = async ({ request, cookies, url }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const q = z
    .object({ prospecto: z.coerce.number().int().positive(), src: localImage })
    .safeParse(Object.fromEntries(url.searchParams));
  if (!q.success) return fail('invalid_input', 422);
  try {
    await deleteMedia(q.data.prospecto, q.data.src);
    return json({ ok: true });
  } catch (error) {
    log('equipo.media', error);
    return fail('unavailable', 503);
  }
};
