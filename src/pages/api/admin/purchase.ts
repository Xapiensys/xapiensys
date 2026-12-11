import type { APIRoute } from 'astro';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/server/adminAuth';
import {
  createPurchase,
  purchaseCatalog,
  purchaseStatuses,
  updatePurchase,
} from '@/lib/server/purchases';
import { log } from '@/lib/server/http';
import { normalizePhone } from '@/lib/phone';

export const prerender = false;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const common = {
  email: z.union([z.literal(''), z.email().max(160)]).transform((v) => v.toLowerCase() || null),
  phone: text(32).transform((v) => (v ? normalizePhone(v, 'PE') : null)),
  status: z.enum(purchaseStatuses),
  accessUntil: z.union([z.literal(''), z.iso.date()]).transform((v) => v || null),
  note: text(500),
};
const updateSchema = z.object({ id: z.coerce.number().int().positive(), ...common });
const createSchema = z
  .object({
    buyerName: z.string().trim().min(2).max(80),
    items: z.array(z.string().max(40)).min(1).max(12),
    amount: z.coerce.number().min(0).max(1_000_000),
    leadCode: text(12).transform((v) => v?.toUpperCase() ?? null),
    ...common,
  })
  .refine((v) => v.email || v.phone, { message: 'contacto' });

/** Registra o actualiza una venta (formulario clásico del panel) y vuelve al listado. */
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!isAdmin(cookies)) return redirect('/admin/login', 303);
  if (!sameOrigin(request)) return new Response('Origen no permitido', { status: 403 });
  const form = await request.formData();
  const raw = {
    ...Object.fromEntries([...form].filter(([, v]) => typeof v === 'string')),
    items: form.getAll('items').filter((v): v is string => typeof v === 'string'),
  };
  const back = (result: string) => redirect(`/admin/clientes?${result}`, 303);
  try {
    if (form.has('id')) {
      const parsed = updateSchema.safeParse(raw);
      if (!parsed.success) return back('error=datos');
      const { id, ...values } = parsed.data;
      return back((await updatePurchase(id, values)) ? `guardado=${id}#venta-${id}` : 'error=bd');
    }
    const parsed = createSchema.safeParse(raw);
    if (!parsed.success) return back('error=datos');
    const known = new Set((await purchaseCatalog()).map((c) => c.id));
    if (parsed.data.items.some((i) => !known.has(i))) return back('error=datos');
    const id = await createPurchase(parsed.data);
    return back(id ? `guardado=${id}#venta-${id}` : 'error=bd');
  } catch (error) {
    log('admin.purchase', error);
    return back('error=bd');
  }
};
