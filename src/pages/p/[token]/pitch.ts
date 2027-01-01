import type { APIRoute } from 'astro';
import { clean } from '../../../../apps/pitch/src/data.js';
import { pitchLink } from '@/lib/equipo/pitchLink';
import { DEMO_LINK_DAYS } from '@/lib/pitch/contract';
import { isAdmin, pitchKey } from '@/lib/server/adminAuth';
import { demoByToken } from '@/lib/server/equipo';
import { log } from '@/lib/server/http';
import { isPreviewBot, publicPitch, signPitch } from '@/lib/server/pitchAccess';

export const prerender = false;

/**
 * Lo que recibe el dueño: `/p/<token>/pitch`. Abre su pitch con los datos de hoy, y su página web
 * está dentro. Vence junto con ella.
 */
export const GET: APIRoute = async ({ params, url, cookies, request, redirect }) => {
  const token = params.token ?? '';
  // Sin pitch que mostrar, la página de la propuesta explica si venció o no existe.
  let to = `/p/${encodeURIComponent(token)}`;
  try {
    const found = await demoByToken(token, {
      count: !isAdmin(cookies) && !isPreviewBot(request),
    });
    if (found && !found.expired) {
      const link = pitchLink(found.data.business, {
        data: found.data,
        token,
        origin: url.origin,
      });
      const data = publicPitch.parse(clean(Object.fromEntries(new URL(link, url).searchParams)));
      const until = found.row.expiresAt?.getTime() ?? Date.now() + DEMO_LINK_DAYS * 86_400_000;
      to = signPitch(data, until, pitchKey());
    }
  } catch (error) {
    log('p.pitch', error);
  }
  const res = redirect(to, 302);
  res.headers.set('cache-control', 'no-store');
  res.headers.set('x-robots-tag', 'noindex, nofollow');
  return res;
};
