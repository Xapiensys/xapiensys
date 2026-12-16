import type { APIRoute } from 'astro';
import { isAdmin } from '@/lib/server/adminAuth';
import { fail } from '@/lib/server/http';
import protocol from '../../../lib/content/production.mjs?raw';
import motor from '../../../../scripts/production/motor.mjs?raw';

export const prerender = false;
export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdmin(cookies)) return fail('Inicia sesión para continuar.', 401);
  const standalone = motor.replace(
    /import\s*\{[^}]*\}\s*from\s*['"][^'"]+production\.mjs['"];?/,
    '',
  );
  return new Response(protocol + '\n' + standalone, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'private, no-store',
      'Content-Disposition': 'attachment; filename="motor-xapiensys.mjs"',
    },
  });
};
