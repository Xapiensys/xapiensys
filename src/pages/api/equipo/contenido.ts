import type { APIRoute } from 'astro';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { getDb, schema } from '@/lib/server/db';
import { fail, json, readJson } from '@/lib/server/http';
import { engine } from '@/lib/content-engine/content-engine.schema';
import { maxBytes } from '@/lib/content-engine/vocabulary';
import { openStudio, team } from '@/lib/server/contentEngine';

export const prerender = false;
const table = schema.contentEngine;

const payload = z.strictObject({
  document: engine,
  revision: z.int().min(0).max(2147483646),
  validateOnly: z.boolean(),
});
export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdmin(cookies)) return fail('Inicia sesión para continuar.', 401);
  try {
    return json(await openStudio());
  } catch {
    return fail('No se pudo abrir el banco. Verifica la migración y el contrato.', 503);
  }
};
export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies))
    return fail('Sesión vencida. Exporta la copia antes de volver a ingresar.', 401);
  if (!sameOrigin(request)) return fail('Origen no permitido.', 403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return fail('Se requiere JSON.', 415);
  let raw;
  try {
    raw = await readJson(request, maxBytes + 256);
  } catch {
    return fail('JSON inválido o demasiado grande. Máximo 1 MiB.');
  }
  const parsed = payload.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return fail(
      issue.code === 'custom' ? issue.message : 'Revisa el formato V4 en ' + issue.path.join('.'),
      422,
    );
  }
  const { revision, document, validateOnly } = parsed.data;
  if (new TextEncoder().encode(JSON.stringify(document)).length > maxBytes)
    return fail('El banco supera 1 MiB.', 413);
  if (validateOnly) return json({ document, revision });
  try {
    const db = getDb();
    if (!db) return fail('Sin base de datos. Exporta tu copia.', 503);
    const values = { revision: revision + 1, document, updatedAt: new Date() };
    const result =
      revision === 0
        ? await db
            .insert(table)
            .values({ id: team, ...values })
            .onConflictDoNothing()
            .returning({ id: table.id })
        : await db
            .update(table)
            .set(values)
            .where(and(eq(table.id, team), eq(table.revision, revision)))
            .returning({ id: table.id });
    if (!result.length)
      return fail(
        'Otra sesión guardó cambios. Exporta tu versión y recarga antes de conciliar.',
        409,
      );
    return json({ document, revision: values.revision });
  } catch {
    return fail('No se guardó. Conserva una copia y vuelve a intentarlo.', 503);
  }
};
