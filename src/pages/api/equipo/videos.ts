import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { fail, json, log, readJson } from '@/lib/server/http';
import { boardSchema } from '@/lib/content/videos';
import { openBoard, saveBoard } from '@/lib/server/videos';

export const prerender = false;

const payload = z.strictObject({ board: boardSchema, revision: z.int().min(0).max(2147483646) });

/** Tablero de CONTENIDO: leer y guardar (solo equipo). */
export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdmin(cookies)) return fail('Inicia sesión para continuar.', 401);
  try {
    return json(await openBoard());
  } catch (error) {
    log('equipo.videos.get', error);
    return fail('No pude abrir tus videos. Intenta de nuevo.', 503);
  }
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies)) return fail('Tu sesión venció. Vuelve a ingresar.', 401);
  if (!sameOrigin(request)) return fail('Origen no permitido.', 403);
  let raw;
  try {
    raw = await readJson(request, 4_000_000);
  } catch {
    return fail('Datos demasiado grandes.', 413);
  }
  const parsed = payload.safeParse(raw);
  if (!parsed.success) return fail('Revisa los datos del video.', 422);
  try {
    const revision = await saveBoard(parsed.data.board, parsed.data.revision);
    if (revision === null) return fail('Se guardó un cambio desde otra pestaña.', 409);
    return json({ revision });
  } catch (error) {
    log('equipo.videos.put', error);
    return fail('No se guardó. Revisa tu conexión.', 503);
  }
};
