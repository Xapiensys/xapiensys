import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

const text = z.string().trim().min(1).max(80);
const photo = z.union([z.literal(''), z.url({ protocol: /^https?$/ }).max(4096)]);

// Solo se firma la información que el cliente verá en la presentación.
export const publicPitch = z.strictObject({
  negocio: text,
  dominio: text,
  rubro: text,
  distrito: text.max(60),
  servicio: text.max(60),
  precio: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/),
  modo: z.enum(['159', '299']),
  foto1: photo,
  foto2: photo,
  foto3: photo,
  /** Web de muestra del mismo negocio (`/p/<token>`): solo rutas propias. */
  demo: z
    .string()
    .regex(/^(\/p\/[\w-]{16,32})?$/)
    .default(''),
});

/** WhatsApp y similares abren el enlace solos para armar la vista previa: no es una visita. */
export const isPreviewBot = (request: Request): boolean =>
  /^whatsapp\/|facebookexternalhit|bot\b|crawler|spider/i.test(
    request.headers.get('user-agent') ?? '',
  );

function signature(query: URLSearchParams, key: Buffer) {
  const canonical = new URLSearchParams(query);
  canonical.delete('firma');
  canonical.sort();
  return createHmac('sha256', key)
    .update('xapiensys:equipo:pitch:v1:' + canonical.toString())
    .digest('base64url');
}

export function signPitch(data: z.infer<typeof publicPitch>, expires: number, key: Buffer) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(publicPitch.parse(data))) {
    if (value) query.set(name, value);
  }
  query.set('vence', String(expires));
  query.set('firma', signature(query, key));
  return '/equipo/pitch?' + query.toString();
}

export function validPitch(query: URLSearchParams, key: Buffer, now = Date.now()) {
  const mac = query.get('firma') ?? '';
  const expires = Number(query.get('vence'));
  if (!Number.isSafeInteger(expires) || expires <= now || query.getAll('firma').length !== 1)
    return false;
  return (
    /^[\w-]{43}$/.test(mac) && timingSafeEqual(Buffer.from(mac), Buffer.from(signature(query, key)))
  );
}
