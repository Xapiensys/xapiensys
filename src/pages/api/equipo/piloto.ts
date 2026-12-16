import type { APIRoute } from 'astro';
import { isAdmin } from '@/lib/server/adminAuth';
import { fail } from '@/lib/server/http';
import mezcla from '@/components/equipo/piloto/mezcla.b64?raw';

export const prerender = false;

export const GET: APIRoute = ({ cookies }) => {
  if (!isAdmin(cookies)) return fail('Inicia sesión para ver el piloto.', 401);
  return new Response(Uint8Array.from(Buffer.from(mezcla, 'base64')), {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
};
