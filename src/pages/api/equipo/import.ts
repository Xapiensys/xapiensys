import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { importCapture } from '@/lib/server/equipo';
import { readCapture } from '@/lib/equipo/capture';
import { log } from '@/lib/server/http';
import { rubroIds } from '@/lib/pitch/contract';

export const prerender = false;

const MAX_BYTES = 2_000_000;
const rubroSchema = z.union([z.literal(''), z.enum(rubroIds)]).transform((v) => v || undefined);

/** Importa una captura de Google Maps (JSON del script local o CSV) al radar. */
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!isAdmin(cookies)) return redirect('/admin/login?next=/equipo/admin', 303);
  if (!sameOrigin(request)) return new Response('Origen no permitido', { status: 403 });
  const back = (q: string) => redirect(`/equipo/admin?${q}#importar`, 303);
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return back('error=pesado');
  try {
    const form = await request.formData();
    const file = form.get('archivo');
    const pasted = form.get('datos');
    let text = '';
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_BYTES) return back('error=pesado');
      text = await file.text();
    } else if (typeof pasted === 'string') text = pasted.slice(0, MAX_BYTES);
    if (!text.trim()) return back('error=vacio');
    const rubro = rubroSchema.safeParse(form.get('rubro') ?? '');
    let parsed;
    try {
      parsed = readCapture(text);
    } catch {
      return back('error=formato');
    }
    if (!parsed.records.length) return back('error=formato');
    const result = await importCapture(parsed.records, rubro.success ? rubro.data : undefined);
    if (!result) return back('error=bd');
    return back(
      `importados=${result.added}&actualizados=${result.updated}&descartados=${parsed.skipped}`,
    );
  } catch (error) {
    log('equipo.import', error);
    return back('error=bd');
  }
};
