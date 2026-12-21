import type { APIRoute } from 'astro';
import { z } from 'zod';
import { prepareEpisode } from '@/lib/content/chat';
import { studioId } from '@/lib/content/webStudio';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { getDb, schema } from '@/lib/server/db';
import { openBoard, saveBoard } from '@/lib/server/videos';
import { fail, json, readJson } from '@/lib/server/http';

export const prerender = false;
const payload = z.strictObject({
  revision: z.int().min(0).max(2147483646),
  target: studioId.nullable(),
  episode: z.record(z.string(), z.unknown()),
});
const conflict = () =>
  fail('El tablero cambió. Conserva el texto y recarga antes de reintentar.', 409);

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies)) return fail('Vuelve a ingresar al panel.', 401);
  if (!sameOrigin(request)) return fail('Origen no permitido.', 403);
  const body = payload.safeParse(await readJson(request, 1000000).catch(() => null));
  if (!body.success) return fail('Revisa el formato y el tamaño del episodio.', 422);
  const { revision, target, episode } = body.data;
  const db = getDb();
  if (!db) return fail('Sin conexión a la base de datos.', 503);
  try {
    const current = await openBoard();
    if (current.revision !== revision) return conflict();
    let plan;
    try {
      plan = await prepareEpisode(current.board, target, episode);
    } catch (e) {
      return fail(
        e instanceof Error && !(e instanceof z.ZodError)
          ? e.message
          : 'Revisa los datos del episodio.',
        422,
      );
    }
    const { board, studio, videoId, draftId } = plan;
    const saved = await db.transaction(async (tx) => {
      const next = await saveBoard(board, revision, tx);
      if (next === null) return null;
      // Si falla el segundo registro, PostgreSQL revierte también la ficha.
      await tx.insert(schema.contentEngine).values({
        id: 'studio:' + videoId + ':' + draftId,
        revision: 1,
        document: studio,
        updatedAt: new Date(),
      });
      return next;
    });
    return saved === null ? conflict() : json({ revision: saved, board, videoId, draftId }, 201);
  } catch {
    return fail('No se confirmó el guardado. Comprueba el tablero antes de reintentar.', 503);
  }
};
