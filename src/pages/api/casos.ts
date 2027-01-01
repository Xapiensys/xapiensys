import type { APIRoute } from 'astro';
import { publicCases, type PublicCase } from '@/lib/server/demos';
import { json, log } from '@/lib/server/http';

export const prerender = false;

/** Webs entregadas cuyo dueño autorizó mostrarlas (sección «Casos» de /proyectos). */
export const GET: APIRoute = async () => {
  let cases: PublicCase[] = [];
  try {
    cases = await publicCases();
  } catch (error) {
    log('casos', error);
  }
  return json({ cases }, 200, { 'cache-control': 'public, max-age=60, s-maxage=300' });
};
