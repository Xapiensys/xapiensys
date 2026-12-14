import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import {
  addToRoute,
  discardProspects,
  createManualProspect,
  removeFromRoute,
  updateProspect,
} from '@/lib/server/equipo';
import { log } from '@/lib/server/http';
import { prospectStatuses } from '@/lib/equipo/prospects';
import { rubroIds } from '@/lib/pitch/contract';

export const prerender = false;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  rubro: z.enum(rubroIds),
  address: text(160),
  district: text(60),
  phone: text(32),
  notes: text(500),
});
const updateSchema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(prospectStatuses).optional(),
  rubro: z.enum(rubroIds).optional(),
  notes: text(2000).optional(),
  manualAdjust: z.coerce.number().int().min(-10).max(10).optional(),
  nextActionAt: z
    .union([z.literal(''), z.iso.date()])
    .transform((v) => v || null)
    .optional(),
});
const idsSchema = z.array(z.coerce.number().int().positive()).min(1).max(40);

/** Formularios clásicos del radar: crear, actualizar y armar la ruta del día. */
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!isAdmin(cookies)) return redirect('/admin/login?next=/equipo/admin', 303);
  if (!sameOrigin(request)) return new Response('Origen no permitido', { status: 403 });
  const form = await request.formData();
  const action = form.get('accion');
  const raw = Object.fromEntries([...form].filter(([, v]) => typeof v === 'string'));
  const returnTo =
    typeof raw.volver === 'string' && /^\/equipo(\/[\w/-]*)?(\?[\w=&%.-]*)?$/.test(raw.volver)
      ? raw.volver
      : '/equipo/admin';
  const back = (q: string, hash = '') =>
    redirect(`${returnTo}${returnTo.includes('?') ? '&' : '?'}${q}${hash}`, 303);
  try {
    if (action === 'crear') {
      const p = createSchema.safeParse(raw);
      if (!p.success) return back('error=datos');
      const id = await createManualProspect(p.data);
      return id ? redirect(`/equipo/objetivo/${id}?guardado=1`, 303) : back('error=bd');
    }
    if (action === 'ruta') {
      const ids = idsSchema.safeParse(form.getAll('ids'));
      if (!ids.success) return back('error=seleccion');
      return (await addToRoute(ids.data)) ? back('ruta=1', '#ruta') : back('error=bd');
    }
    if (action === 'descartar') {
      const ids = idsSchema.safeParse(form.getAll('ids'));
      if (!ids.success) return back('error=seleccion');
      return (await discardProspects(ids.data))
        ? back('descartados=' + ids.data.length)
        : back('error=bd');
    }
    if (action === 'quitar-ruta') {
      const id = z.coerce.number().int().positive().safeParse(raw.id);
      if (!id.success) return back('error=datos');
      return (await removeFromRoute(id.data)) ? back('ruta=1', '#ruta') : back('error=bd');
    }
    const p = updateSchema.safeParse(raw);
    if (!p.success) return back('error=datos');
    const { id, ...values } = p.data;
    return (await updateProspect(id, values)) ? back('guardado=1') : back('error=bd');
  } catch (error) {
    log('equipo.prospect', error);
    return back('error=bd');
  }
};
