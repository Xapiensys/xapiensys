/**
 * Estadísticas de la cabecera de Equipo: solo responde con datos si hay sesión de /admin.
 * Sin sesión devuelve 204 y borra la pista `xp_team` para que el navegador deje de preguntar.
 */
import type { APIRoute } from 'astro';
import { isAdmin, TEAM_HINT_COOKIE } from '@/lib/server/adminAuth';
import { todayStats } from '@/lib/server/trafficStats';
import { log } from '@/lib/server/http';

export const prerender = false;

const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };

export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdmin(cookies)) {
    cookies.delete(TEAM_HINT_COOKIE, { path: '/' });
    return new Response(null, { status: 204, headers });
  }
  let today = null;
  try {
    today = await todayStats();
  } catch (error) {
    log('admin.pill', error);
  }
  return new Response(JSON.stringify({ today }), {
    status: 200,
    headers: { ...headers, 'content-type': 'application/json' },
  });
};
