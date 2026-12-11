import type { APIRoute } from 'astro';
import {
  leadRequestSchema,
  labelOf,
  sectorOptions,
  offerOptions,
  requestProductOptions,
  countryOptions,
  budgetOptions,
  type LeadRequest,
} from '@/lib/quote';
import { customerIdOf } from '@/lib/server/auth';
import { createLead, attachLeadToChat } from '@/lib/server/leads';
import { rateLimit } from '@/lib/server/rateLimit';
import { verifyTurnstile } from '@/lib/server/turnstile';
import { chatSessionExists } from '@/lib/server/chatStore';
import { clientIp, fail, hashIp, json, log, readJson, summarizeUserAgent } from '@/lib/server/http';

export const prerender = false;

/** Envío clásico de formulario (sin JS): se convierte al mismo esquema que el JSON. */
async function readForm(request: Request): Promise<unknown> {
  const form = await request.formData();
  const get = (k: string) => {
    const v = form.get(k);
    return typeof v === 'string' ? v : undefined;
  };
  const source = get('source');
  return {
    source: source === 'diagnostico' || source === 'solicitud' ? source : 'form',
    product: get('product') || undefined,
    country: get('country') || undefined,
    budget: get('budget') || undefined,
    name: get('name'),
    siteUrl: get('siteUrl'),
    sector: get('sector') || undefined,
    company: get('company'),
    phone: get('phone'),
    email: get('email'),
    needs: form.getAll('needs').filter((v): v is string => typeof v === 'string'),
    message: get('message'),
    consent: get('consent') === 'on' || get('consent') === 'true',
    website: get('website'),
    turnstileToken: get('cf-turnstile-response'),
  };
}

/** Página del formulario que envió (solo rutas conocidas, para no abrir un redirect arbitrario). */
const knownForms = ['/diagnostico', '/cotizar', ...offerOptions.map((o) => `/${o.value}`)];
function backPath(request: Request): string {
  try {
    const path = new URL(request.headers.get('referer') ?? '').pathname.replace(/\/$/, '');
    return knownForms.includes(path) ? path : '/contacto';
  } catch {
    return '/contacto';
  }
}

/** Solicitud de cotización: producto, país y presupuesto van al inicio del mensaje (sin migrar la BD). */
function requestMessage(input: LeadRequest): string | undefined {
  if (input.source !== 'solicitud') return input.message;
  const lines = [
    `Producto: ${labelOf(requestProductOptions, input.product)}`,
    `País: ${labelOf(countryOptions, input.country)}`,
    `Presupuesto: ${input.budget ? labelOf(budgetOptions, input.budget) : 'No indicado'}`,
  ];
  return `${lines.join('\n')}\n\n${input.message ?? ''}`.trim();
}

export const POST: APIRoute = async (context) => {
  const isForm = (context.request.headers.get('content-type') ?? '').includes(
    'application/x-www-form-urlencoded',
  );
  const res = await handle(context, isForm);
  if (!isForm) return res;
  // Sin JS: redirigimos a /gracias o de vuelta al formulario.
  const data = (await res.json()) as { ok: boolean; leadCode?: string; error?: string };
  const to = data.ok
    ? `/gracias?codigo=${encodeURIComponent(data.leadCode ?? '')}`
    : `${backPath(context.request)}?error=${data.error ?? 'error'}`;
  return context.redirect(to, 303);
};

const handle = async ({ request }: Parameters<APIRoute>[0], isForm: boolean): Promise<Response> => {
  let body: unknown;
  try {
    body = isForm ? await readForm(request) : await readJson(request);
  } catch {
    return fail('invalid_json');
  }
  const parsed = leadRequestSchema.safeParse(body);
  if (!parsed.success) return fail('invalid_input', 422);
  const input = parsed.data;

  // Honeypot: respondemos como éxito para no dar pistas al bot.
  if (input.website) return json({ ok: true, leadCode: 'XP-0000' });

  const ip = clientIp(request);
  const ipHash = await hashIp(ip);
  if (!(await rateLimit(`${ipHash}:lead`, 5, 60 * 60 * 1000))) return fail('rate_limited', 429);

  // El chat ya pasó sus propios límites de sesión (exige una sesión real); los formularios, Turnstile.
  if (input.source === 'chat') {
    if (!input.chatSessionId || !(await chatSessionExists(input.chatSessionId)))
      return fail('invalid_session', 403);
  } else if (!(await verifyTurnstile(input.turnstileToken, ip))) {
    return fail('captcha_failed', 403);
  }

  try {
    const { code, id } = await createLead({
      source: input.source,
      name: input.name,
      company: input.company,
      phone: input.phone,
      email: input.email,
      needs: input.product ? [input.product] : input.needs,
      sector: input.sector ? labelOf(sectorOptions, input.sector) : undefined,
      message: requestMessage(input),
      siteUrl: input.siteUrl,
      utm: input.utm,
      userAgent: summarizeUserAgent(request.headers.get('user-agent')),
      country: request.headers.get('x-vercel-ip-country'),
      customerId: await customerIdOf(request),
    });
    if (input.chatSessionId && id) await attachLeadToChat(input.chatSessionId, id);
    return json({ ok: true, leadCode: code });
  } catch (error) {
    log('api/lead', error);
    return fail('unavailable', 503);
  }
};

export const ALL: APIRoute = () => fail('method_not_allowed', 405, { allow: 'POST' });
