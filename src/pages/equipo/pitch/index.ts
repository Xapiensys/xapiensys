import type { APIRoute } from 'astro';
import { adminEnabled, isAdmin, pitchKey } from '@/lib/server/adminAuth';
import { validPitch } from '@/lib/server/pitchAccess';
import html from '../../../../apps/pitch/.generated/entry.html?raw';

export const prerender = false;
const headers = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'private, no-store',
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
};

export const GET: APIRoute = ({ cookies, url }) => {
  const params = url.searchParams;
  const viewer = params.has('firma') || params.has('vence');
  // Un enlace de cliente siempre abre en modo lectura, incluso para quien lo preparó.
  if (viewer) {
    if (!adminEnabled() || !validPitch(params, pitchKey())) {
      return new Response(
        `<!doctype html><html lang="es-PE"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Enlace no disponible · Xapiensys</title>
        <body style="margin:0;background:#060914;color:white;display:grid;place-items:center;min-height:100svh;font:16px system-ui">
        <main style="padding:2rem;max-width:28rem"><img width="42" src="/logo.svg" alt="Xapiensys">
        <h1>Este enlace ya no está disponible.</h1><p>Solicita una nueva presentación a quien te envió el enlace por WhatsApp.</p></main></body></html>`,
        { status: 403, headers },
      );
    }
  } else if (!isAdmin(cookies)) {
    const next = '/equipo/pitch' + url.search;
    const location = '/admin/login?next=' + (url.search ? encodeURIComponent(next) : next);
    return new Response(null, { status: 302, headers: { ...headers, location } });
  }
  const audience = viewer ? 'cliente' : 'equipo';
  return new Response(
    html.replace('<head>', `<head><meta name="pitch-audience" content="${audience}">`),
    { headers },
  );
};
