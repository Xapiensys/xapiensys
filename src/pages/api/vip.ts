import type { APIRoute } from 'astro';
import { z } from 'zod';
import { sameOrigin } from '@/lib/server/adminAuth';
import { rateLimit } from '@/lib/server/rateLimit';
import { clientIp, fail, hashIp, json, log, readJson } from '@/lib/server/http';
import { checkVipKey, vipEnabled, vipLinks } from '@/lib/server/vip';

export const prerender = false;

const bodySchema = z.object({ key: z.string().trim().min(1).max(128) });

/** Valida la clave VIP y devuelve los enlaces reales de las apps. */
export const POST: APIRoute = async ({ request }) => {
  if (!sameOrigin(request)) return fail('origen', 403);
  if (!vipEnabled()) return fail('no_disponible', 503);

  const ipHash = await hashIp(clientIp(request));
  // 5 intentos cada 15 minutos por IP (Postgres si hay BD; si no, memoria por instancia).
  if (!(await rateLimit(`${ipHash}:vip`, 5, 15 * 60 * 1000))) return fail('limite', 429);

  let body: unknown;
  try {
    body = await readJson(request, 1024);
  } catch {
    return fail('formato');
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success || !checkVipKey(parsed.data.key)) return fail('clave', 401);

  try {
    return json({ ok: true, links: await vipLinks() });
  } catch (error) {
    log('vip', error);
    return fail('no_disponible', 503);
  }
};
