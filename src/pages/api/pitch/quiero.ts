import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { markWanted } from '@/lib/server/demos';
import { clientIp, fail, hashIp, json, log, readJson } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rateLimit';

export const prerender = false;

/** El dueño tocó «Quiero esta web» en su demo. No pide ni guarda datos personales. */
export const POST: APIRoute = async ({ request, cookies }) => {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = z
    .object({ token: z.string().regex(/^[\w-]{16,32}$/) })
    .safeParse(await readJson(request, 400).catch(() => null));
  if (!body.success) return fail('invalid_input', 422);
  // El equipo prueba el botón todo el tiempo: eso no es un cliente interesado.
  if (isAdmin(cookies)) return json({ ok: true });
  try {
    if (!(await rateLimit(`${await hashIp(clientIp(request))}:quiero`, 10, 3_600_000)))
      return fail('limite', 429);
    await markWanted(body.data.token);
  } catch (error) {
    log('pitch.quiero', error);
  }
  return json({ ok: true });
};
