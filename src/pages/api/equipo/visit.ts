import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import { logVisit } from '@/lib/server/equipo';
import { log } from '@/lib/server/http';
import { lostReasons, visitOutcomes } from '@/lib/equipo/prospects';

export const prerender = false;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const schema = z.object({
  id: z.coerce.number().int().positive(),
  outcome: z.enum(visitOutcomes),
  reason: z.union([z.literal(''), z.enum(lostReasons)]).transform((v) => v || null),
  note: text(600),
  contactName: text(80),
  contactPhone: text(32),
});

/** Resultado de una visita, desde el celular en la puerta del negocio. */
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!isAdmin(cookies)) return redirect('/admin/login?next=/equipo/admin', 303);
  if (!sameOrigin(request)) return new Response('Origen no permitido', { status: 403 });
  const raw = Object.fromEntries(
    [...(await request.formData())].filter(([, v]) => typeof v === 'string'),
  );
  const parsed = schema.safeParse(raw);
  const id = Number(raw.id) || 0;
  if (!parsed.success) return redirect(`/equipo/objetivo/${id}?error=datos`, 303);
  try {
    const { id: pid, ...v } = parsed.data;
    const r = await logVisit(pid, v);
    if (!r.ok) return redirect(`/equipo/objetivo/${pid}?error=bd`, 303);
    const q = r.leadCode ? `lead=${r.leadCode}` : r.leadSkipped ? 'sinlead=1' : 'visita=1';
    return redirect(`/equipo/objetivo/${pid}?${q}`, 303);
  } catch (error) {
    log('equipo.visit', error);
    return redirect(`/equipo/objetivo/${id}?error=bd`, 303);
  }
};
