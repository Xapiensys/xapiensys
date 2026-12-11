import type { APIRoute } from 'astro';
import { getAuth } from '@/lib/server/auth';
import { fail, log } from '@/lib/server/http';

export const prerender = false;

/**
 * Rutas de Better Auth (/api/auth/*): ingreso, registro, códigos, redes sociales y sesión.
 * Los límites por IP, Turnstile y validaciones propias están en el hook `guard` de auth.ts.
 */
export const ALL: APIRoute = async ({ request }) => {
  const auth = getAuth();
  if (!auth) return fail('no_disponible', 503);
  try {
    return await auth.handler(request);
  } catch (error) {
    log('api/auth', error);
    return fail('no_disponible', 503);
  }
};
