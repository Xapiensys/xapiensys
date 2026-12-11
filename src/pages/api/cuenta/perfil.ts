import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { sameOrigin } from '@/lib/server/adminAuth';
import { getCustomer } from '@/lib/server/auth';
import { getDb, schema } from '@/lib/server/db';
import { fail, json, log, readJson } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rateLimit';
import { normalizePhone } from '@/lib/phone';

export const prerender = false;

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const bodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  company: optional(120).optional(),
  contactPhone: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(/^\+?[\d\s()-]{7,20}$/),
    ])
    .optional(),
  /** Solo se registra la primera vez; retirarlo equivale a eliminar la cuenta. */
  consent: z.literal(true).optional(),
});

/** Datos del cliente con sesión: nombre, empresa, teléfono de contacto y consentimiento. */
export const POST: APIRoute = async ({ request }) => {
  if (!sameOrigin(request)) return fail('origen', 403);
  let body: unknown;
  try {
    body = await readJson(request, 2048);
  } catch {
    return fail('formato');
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return fail('datos', 422);
  try {
    const me = await getCustomer(request);
    const db = getDb();
    if (!me || !db) return fail('sesion', 401);
    if (!(await rateLimit(`${me.user.id}:perfil`, 30, 60 * 60 * 1000))) return fail('limite', 429);
    const { name, company, contactPhone, consent } = parsed.data;
    await db
      .update(schema.customers)
      .set({
        name,
        ...(company !== undefined ? { company } : {}),
        ...(contactPhone !== undefined
          ? {
              contactPhone: contactPhone
                ? normalizePhone(contactPhone, request.headers.get('x-vercel-ip-country'))
                : null,
            }
          : {}),
        ...(consent && !me.user.consentAt ? { consentAt: new Date() } : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.customers.id, me.user.id));
    return json({ ok: true });
  } catch (error) {
    log('api/cuenta/perfil', error);
    return fail('no_disponible', 503);
  }
};
