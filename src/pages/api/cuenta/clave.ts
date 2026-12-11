import type { APIRoute } from 'astro';
import { APIError } from 'better-auth/api';
import { z } from 'zod';
import { sameOrigin } from '@/lib/server/adminAuth';
import { getAuth, getCustomer } from '@/lib/server/auth';
import { fail, json, log, readJson } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rateLimit';

export const prerender = false;

const bodySchema = z.object({ password: z.string().min(8).max(128) });

/**
 * Crea la primera contraseña de quien entró con una red social o con su teléfono.
 * Si ya tiene una, se cambia con /api/auth/change-password (pide la actual).
 */
export const POST: APIRoute = async ({ request }) => {
  if (!sameOrigin(request)) return fail('origen', 403);
  let body: unknown;
  try {
    body = await readJson(request, 1024);
  } catch {
    return fail('formato');
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return fail('PASSWORD_TOO_SHORT', 422);
  try {
    const auth = getAuth();
    const me = await getCustomer(request);
    if (!auth || !me) return fail('sesion', 401);
    if (!(await rateLimit(`${me.user.id}:clave`, 10, 60 * 60 * 1000))) {
      return fail('RATE_LIMITED', 429);
    }
    await auth.api.setPassword({
      body: { newPassword: parsed.data.password },
      headers: request.headers,
    });
    return json({ ok: true });
  } catch (error) {
    if (error instanceof APIError) return fail(error.body?.code ?? 'error', error.statusCode);
    log('api/cuenta/clave', error);
    return fail('no_disponible', 503);
  }
};
