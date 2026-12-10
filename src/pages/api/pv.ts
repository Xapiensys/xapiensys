/**
 * Registro de visitas propio (lo lee /admin/estadisticas). Sin cookies y sin guardar la IP:
 * solo un hash diario de IP + navegador, para contar visitantes únicos del día.
 * Nunca falla hacia el cliente: responde 204 siempre.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb, schema } from '@/lib/server/db';
import { clientIp, hashIp, log, readJson } from '@/lib/server/http';
import { isAdmin } from '@/lib/server/adminAuth';
import { rateLimit } from '@/lib/server/rateLimit';

export const prerender = false;

const Body = z.object({
  p: z.string().startsWith('/').max(200),
  r: z.string().max(500).optional(),
  u: z.string().max(60).optional(),
});

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit/i;
const noContent = () =>
  new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const ua = request.headers.get('user-agent') ?? '';
    if (!ua || BOT.test(ua)) return noContent();
    // Las visitas de Jefferson con sesión abierta no cuentan.
    if (isAdmin(cookies)) return noContent();
    const db = getDb();
    if (!db) return noContent();

    const parsed = Body.safeParse(await readJson(request, 2048));
    if (!parsed.success) return noContent();
    const { p, r, u } = parsed.data;
    if (p.startsWith('/admin') || p.startsWith('/api')) return noContent();

    const ip = clientIp(request);
    const ipHash = await hashIp(ip);
    if (!(await rateLimit(`${ipHash}:pv`, 120, 60 * 60 * 1000))) return noContent();

    const day = new Date().toISOString().slice(0, 10);
    const visitor = (await hashIp(`${ip}|${ua}|${day}`)).slice(0, 16);

    let referrer: string | null = null;
    if (r) {
      try {
        const host = new URL(r).hostname.replace(/^www\./, '');
        const own = new URL(request.url).hostname.replace(/^www\./, '');
        if (host && host !== own) referrer = host.slice(0, 120);
      } catch {
        // referrer inválido: se ignora
      }
    }

    await db.insert(schema.pageViews).values({
      path: p.split('?')[0]!.slice(0, 200),
      referrer,
      device: /Mobi|Android|iPhone|iPad/i.test(ua) ? 'movil' : 'pc',
      visitor,
      utmSource: u?.slice(0, 60) ?? null,
    });
  } catch (error) {
    log('pv', error);
  }
  return noContent();
};
