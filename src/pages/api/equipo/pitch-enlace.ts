import type { APIRoute } from 'astro';
import { isAdmin, pitchKey, sameOrigin } from '@/lib/server/adminAuth';
import { shareWithPitch } from '@/lib/server/demos';
import { fail, json, log, readJson } from '@/lib/server/http';
import { publicPitch, signPitch } from '@/lib/server/pitchAccess';
import { DEMO_LINK_DAYS } from '@/lib/pitch/contract';

export const prerender = false;
export const POST: APIRoute = async ({ cookies, request }) => {
  if (!isAdmin(cookies)) return fail('unauthorized', 401);
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const input = publicPitch.safeParse(await readJson(request).catch(() => null));
  if (!input.success) return fail('invalid_input', 422);
  const expires = Date.now() + DEMO_LINK_DAYS * 86_400_000;
  const link = signPitch(input.data, expires, pitchKey());
  if (link.length > 7900) return fail('link_too_long', 422);
  if (input.data.demo) {
    try {
      await shareWithPitch(input.data.demo, expires);
    } catch (error) {
      // Sin su página abierta, el botón del pitch llevaría al dueño a un aviso de error.
      log('equipo.pitch.enlace', error);
      return fail('unavailable', 503);
    }
  }
  return json({ link, days: DEMO_LINK_DAYS });
};
