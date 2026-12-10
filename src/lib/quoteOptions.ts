/**
 * Opciones del cotizador (sin dependencias: se usan en la isla del cliente).
 * Los precios viven solo en `pricing.ts` (servidor).
 */
export const needOptions = [
  { value: 'web', label: 'Página web' },
  { value: 'tienda', label: 'Tienda virtual' },
  { value: 'cubo3d', label: 'Experiencia web 3D' },
  { value: 'chatbot', label: 'Chatbot con IA' },
  { value: 'automatizacion', label: 'Automatización de procesos' },
  { value: 'sistema', label: 'Sistema a medida' },
  { value: 'no_seguro', label: 'No estoy seguro' },
] as const;

export const sectorOptions = [
  { value: 'salud', label: 'Clínica / salud' },
  { value: 'construccion', label: 'Construcción / inmobiliaria' },
  { value: 'comercio', label: 'Comercio / restaurante' },
  { value: 'servicios', label: 'Servicios profesionales' },
  { value: 'otro', label: 'Otro' },
] as const;

export const webScopeOptions = [
  { value: 'basica', label: 'Hasta 5 secciones' },
  { value: 'media', label: '6 a 10 secciones' },
  { value: 'amplia', label: 'Más de 10 secciones o catálogo' },
] as const;

export const chatbotChannelOptions = [
  { value: 'web', label: 'En la web' },
  { value: 'whatsapp', label: 'En WhatsApp' },
  { value: 'ambos', label: 'Web y WhatsApp' },
] as const;

export const automationScopeOptions = [
  { value: '1', label: '1 proceso' },
  { value: '2-3', label: '2 a 3 procesos' },
  { value: '4+', label: '4 o más procesos' },
] as const;

export const timelineOptions = [
  { value: 'urgente', label: 'Urgente (menos de 2 semanas)' },
  { value: 'mes', label: 'Este mes' },
  { value: 'trimestre', label: 'En 1 a 3 meses' },
  { value: 'explorando', label: 'Solo estoy explorando' },
] as const;

/**
 * Catálogo comercial (ids = archivos de `src/content/ofertas`). Vive aquí, sin dependencias,
 * porque lo usan el formulario de cotización (cliente) y la validación Zod (servidor).
 */
export const offerOptions = [
  { value: 'x-sales', label: 'X-Sales AI' },
  { value: 'x-quote', label: 'X-Quote' },
  { value: 'x-studio', label: 'X-Studio' },
  { value: 'web-express', label: 'Web Express' },
] as const;

/** Lo que se puede pedir en el formulario de cotización: el catálogo más dos salidas. */
export const requestProductOptions = [
  ...offerOptions,
  { value: 'a-medida', label: 'Desarrollo a medida' },
  { value: 'no-seguro', label: 'Aún no lo sé' },
] as const;

export const countryOptions = [
  { value: 'PE', label: 'Perú' },
  { value: 'MX', label: 'México' },
  { value: 'CO', label: 'Colombia' },
  { value: 'CL', label: 'Chile' },
  { value: 'EC', label: 'Ecuador' },
  { value: 'BO', label: 'Bolivia' },
  { value: 'AR', label: 'Argentina' },
  { value: 'US', label: 'Estados Unidos' },
  { value: 'ES', label: 'España' },
  { value: 'otro', label: 'Otro país' },
] as const;

/** Presupuesto aproximado (opcional), en dólares para que sirva dentro y fuera de Perú. */
export const budgetOptions = [
  { value: 'lt150', label: 'Menos de US$150' },
  { value: '150-300', label: 'US$150 – US$300' },
  { value: '300-600', label: 'US$300 – US$600' },
  { value: 'gt600', label: 'Más de US$600' },
  { value: 'no-se', label: 'Aún no lo sé' },
] as const;

export type OfferId = (typeof offerOptions)[number]['value'];

export const labelOf = <T extends readonly { value: string; label: string }[]>(
  opts: T,
  value: string | undefined,
): string => opts.find((o) => o.value === value)?.label ?? value ?? '';

export const formatSoles = (n: number): string =>
  `S/ ${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

export type Need = (typeof needOptions)[number]['value'];

export interface QuoteScope {
  web?: (typeof webScopeOptions)[number]['value'];
  chatbot?: (typeof chatbotChannelOptions)[number]['value'];
  automatizacion?: (typeof automationScopeOptions)[number]['value'];
}

export interface QuoteResult {
  ok: true;
  leadCode: string;
  diagnosis: boolean;
  range: { min: number; max: number };
  maintenance: { min: number; max: number };
  includes: string[];
  summary: string;
}
