import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { fail, json, log, readJson } from '@/lib/server/http';
import {
  addPhoto,
  listPhotos,
  makeCover,
  MAX_PHOTO_B64,
  MAX_PHOTOS,
  photoMimes,
  removePhoto,
} from '@/lib/server/photos';

export const prerender = false;

const id = z.coerce.number().int().positive();
const addSchema = z.strictObject({
  action: z.literal('add'),
  prospectId: id,
  mime: z.enum(photoMimes),
  width: z.int().min(64).max(2400),
  height: z.int().min(64).max(2400),
  data: z
    .string()
    .max(MAX_PHOTO_B64)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/),
});
const editSchema = z.strictObject({
  action: z.enum(['remove', 'cover']),
  prospectId: id,
  photoId: id,
});

/** Fotos de un objetivo (solo equipo): listar, subir, borrar y elegir portada. */
export const GET: APIRoute = async ({ cookies, url }) => {
  if (!isAdmin(cookies)) return fail('Inicia sesión para continuar.', 401);
  const p = id.safeParse(url.searchParams.get('prospect'));
  if (!p.success) return fail('Falta el objetivo.', 422);
  try {
    return json({ photos: await listPhotos(p.data), max: MAX_PHOTOS });
  } catch (error) {
    log('equipo.fotos.get', error);
    return fail('No pude abrir las fotos.', 503);
  }
};

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies)) return fail('Tu sesión venció. Vuelve a ingresar.', 401);
  if (!sameOrigin(request)) return fail('Origen no permitido.', 403);
  let raw: unknown;
  try {
    raw = await readJson(request, MAX_PHOTO_B64 + 2_000);
  } catch {
    return fail('La foto pesa demasiado.', 413);
  }
  try {
    const add = addSchema.safeParse(raw);
    if (add.success) {
      const { prospectId, mime, width, height, data } = add.data;
      const photo = await addPhoto({ prospectId, mime, width, height, data });
      if (!photo) return fail(`Máximo ${MAX_PHOTOS} fotos por negocio.`, 409);
      return json({ photo });
    }
    const edit = editSchema.safeParse(raw);
    if (!edit.success) return fail('Revisa la foto.', 422);
    const { action, prospectId, photoId } = edit.data;
    if (action === 'remove') await removePhoto(prospectId, photoId);
    else await makeCover(prospectId, photoId);
    return json({ photos: await listPhotos(prospectId) });
  } catch (error) {
    log('equipo.fotos.post', error);
    return fail('No se guardó la foto. Revisa tu conexión.', 503);
  }
};
