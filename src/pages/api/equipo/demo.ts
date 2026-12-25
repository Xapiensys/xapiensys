import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { missingToPublish, prepareDemo, publishDemo, updateDemoData } from '@/lib/server/demos';
import { createManualProspect, getDemo, setDemoStatus } from '@/lib/server/equipo';
import { forjar } from '@/lib/server/forja';
import { clientIp, fail, hashIp, json, log, readJson } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rateLimit';
import { demoSiteSchema, rubroIds } from '@/lib/pitch/contract';

export const prerender = false;

const id = z.number().int().positive();
const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null)
    .nullable()
    .default(null);

const schema = z.discriminatedUnion('accion', [
  z.object({
    accion: z.literal('crear'),
    nombre: z.string().trim().min(2).max(80),
    rubro: z.enum(rubroIds),
    telefono: opt(32),
    distrito: opt(60),
  }),
  z.object({
    accion: z.literal('guardar'),
    id,
    rev: z.number().int().positive(),
    data: demoSiteSchema,
  }),
  z.object({ accion: z.literal('redactar'), id, contexto: z.string().max(3000).default('') }),
  z.object({
    accion: z.literal('estado'),
    id,
    estado: z.enum(['aprobar', 'compartir', 'borrador']),
  }),
  z.object({
    accion: z.literal('publicar'),
    id,
    dominio: z
      .string()
      .trim()
      .toLowerCase()
      .transform((v) =>
        v
          .replace(/^https?:\/\//, '')
          .replace(/^www\./, '')
          .replace(/\/.*$/, ''),
      )
      .pipe(
        z
          .string()
          .regex(/^([a-z0-9-]+\.)+[a-z]{2,}$/)
          .max(120),
      ),
    repo: opt(200),
    caso: z.boolean(),
    resumen: opt(240),
  }),
]);

const aiAllowed = async (request: Request) =>
  rateLimit(`${await hashIp(clientIp(request))}:forja`, 60, 86_400_000);

/** Última versión guardada: el editor la pide cuando otra persona guardó primero. */
export const GET: APIRoute = async ({ url, cookies }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  const demoId = Number(url.searchParams.get('id'));
  if (!Number.isInteger(demoId) || demoId <= 0) return fail('invalid_input', 422);
  try {
    const found = await getDemo(demoId);
    return found
      ? json({
          ok: true,
          data: found.data,
          rev: found.demo.updatedAt.getTime(),
          prospectId: found.prospect.id,
        })
      : fail('not_found', 404);
  } catch (error) {
    log('equipo.demo', error);
    return fail('unavailable', 503);
  }
};

/** Preparador de demos: todas las acciones del tablero y del editor. */
export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const parsed = schema.safeParse(await readJson(request, 120_000).catch(() => null));
  if (!parsed.success)
    return json(
      { ok: false, error: 'invalid_input', campo: parsed.error.issues[0]?.path.join('.') ?? '' },
      422,
    );
  const v = parsed.data;
  try {
    if (v.accion === 'crear') {
      const prospectId = await createManualProspect({
        name: v.nombre,
        rubro: v.rubro,
        address: null,
        district: v.distrito,
        phone: v.telefono,
        notes: null,
      });
      if (!prospectId) return fail('unavailable', 503);
      const demo = await prepareDemo(prospectId, { useAi: await aiAllowed(request) });
      return demo ? json({ ok: true, id: demo }) : fail('unavailable', 503);
    }
    if (v.accion === 'guardar') {
      const rev = await updateDemoData(v.id, v.data, v.rev);
      if (rev === 'conflicto') return fail('conflicto', 409);
      return rev ? json({ ok: true, rev }) : fail('unavailable', 503);
    }
    const found = await getDemo(v.id);
    if (!found) return fail('not_found', 404);
    if (v.accion === 'redactar') {
      if (!(await aiAllowed(request))) return fail('limite', 429);
      const next = await forjar(found.data.business, {
        palette: found.data.brand.palette,
        context: v.contexto,
        items: found.data.itemsExample ? [] : (found.data.items ?? []),
      });
      // Sin IA configurada no se pisa lo que el equipo ya escribió.
      return next.source === 'ia' ? json({ ok: true, copy: next.copy }) : fail('sin_ia', 503);
    }
    if (v.accion === 'estado') {
      await setDemoStatus(v.id, v.estado);
      const after = await getDemo(v.id);
      return json({
        ok: true,
        status: after?.demo.status,
        expiresAt: after?.demo.expiresAt?.getTime() ?? null,
        rev: after?.demo.updatedAt.getTime(),
      });
    }
    const missing = missingToPublish(found.data);
    if (missing.length) return json({ ok: false, error: 'falta', missing }, 422);
    const done = await publishDemo(v.id, {
      domain: v.dominio,
      repo: v.repo,
      caseOk: v.caso,
      caseSummary: v.resumen,
    });
    return done ? json({ ok: true, domain: v.dominio }) : fail('unavailable', 503);
  } catch (error) {
    log('equipo.demo', error);
    return fail('unavailable', 503);
  }
};
