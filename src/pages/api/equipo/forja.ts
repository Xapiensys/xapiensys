import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { businessOf, getDemo, getProspect, saveDemo, setDemoStatus } from '@/lib/server/equipo';
import { forjar } from '@/lib/server/forja';
import { clientIp, hashIp, log } from '@/lib/server/http';
import { rateLimit } from '@/lib/server/rateLimit';
import { paletteIds } from '@/lib/pitch/contract';

export const prerender = false;

const schema = z.object({
  accion: z.enum(['forjar', 'aprobar', 'compartir', 'borrador']),
  prospectId: z.coerce.number().int().positive(),
  demoId: z.coerce.number().int().positive().optional(),
  palette: z
    .union([z.literal(''), z.enum(paletteIds)])
    .transform((v) => v || undefined)
    .optional(),
  ia: z.literal('1').optional(),
});

/** FORJA: crear o regenerar la demo de un objetivo, aprobarla o compartir su enlace (5 días). */
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!isAdmin(cookies)) return redirect('/admin/login?next=/equipo/admin', 303);
  if (!sameOrigin(request)) return new Response('Origen no permitido', { status: 403 });
  const raw = Object.fromEntries(
    [...(await request.formData())].filter(([, v]) => typeof v === 'string'),
  );
  const parsed = schema.safeParse(raw);
  const pid = Number(raw.prospectId) || 0;
  const back = (q: string) => redirect(`/equipo/objetivo/${pid}?${q}#demo`, 303);
  if (!parsed.success) return back('error=datos');
  const { accion, prospectId, demoId, palette, ia } = parsed.data;
  try {
    if (accion === 'forjar') {
      const found = await getProspect(prospectId);
      if (!found) return back('error=bd');
      // La IA cuesta: tope por día para no llevarse sorpresas.
      const useAi =
        ia === '1' && (await rateLimit(`${await hashIp(clientIp(request))}:forja`, 60, 86_400_000));
      const data = await forjar(businessOf(found.prospect), {
        useAi,
        ...(palette ? { palette } : {}),
      });
      const id = await saveDemo(prospectId, data, demoId);
      return id ? back(`forjada=${id}`) : back('error=bd');
    }
    if (!demoId) return back('error=datos');
    const demo = await getDemo(demoId);
    if (!demo || demo.prospect.id !== prospectId) return back('error=datos');
    await setDemoStatus(demoId, accion);
    return back(`demo=${accion}`);
  } catch (error) {
    log('equipo.forja', error);
    return back('error=bd');
  }
};
