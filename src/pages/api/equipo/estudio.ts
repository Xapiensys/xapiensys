import type { APIRoute } from 'astro';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, schema } from '@/lib/server/db';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { json, fail, readJson } from '@/lib/server/http';
import { studioId, studioSchema, initialStudio } from '@/lib/content/webStudio';
export const prerender = false;
const table = schema.contentEngine;
const payload = z.strictObject({ revision: z.int().min(0).max(2147483646), studio: studioSchema });
const handle: APIRoute = async ({ cookies, request, url }) => {
  if (!isAdmin(cookies)) return fail('Sesión necesaria.', 401);
  const db = getDb();
  if (!db) return fail('Base de datos no disponible.', 503);
  const params = z
    .tuple([studioId, studioId])
    .safeParse([url.searchParams.get('video'), url.searchParams.get('draft')]);
  if (!params.success) return fail('Proyecto inválido.');
  const id = 'studio:' + params.data.join(':');
  try {
    if (request.method === 'GET') {
      const [row] = await db.select().from(table).where(eq(table.id, id)).limit(1);
      return json({
        revision: row?.revision ?? 0,
        studio: row ? studioSchema.parse(row.document) : initialStudio(),
      });
    }
    if (!sameOrigin(request)) return fail('Origen no permitido.', 403);
    const data = payload.safeParse(await readJson(request, 1800000).catch(() => null));
    if (!data.success) return fail('Revisa los datos de la secuencia.', 422);
    const { revision, studio } = data.data;
    const values = { document: studio, revision: revision + 1, updatedAt: new Date() };
    const result = revision
      ? await db
          .update(table)
          .set(values)
          .where(and(eq(table.id, id), eq(table.revision, revision)))
          .returning({ id: table.id })
      : await db
          .insert(table)
          .values({ ...values, id })
          .onConflictDoNothing()
          .returning({ id: table.id });
    return result.length
      ? json({ revision: revision + 1 })
      : fail('Hay otra edición más reciente. Recarga antes de continuar.', 409);
  } catch {
    return fail('No se pudo acceder al estudio.', 503);
  }
};
export const GET = handle;
export const PUT = handle;
