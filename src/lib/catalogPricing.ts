/**
 * Precios del catálogo comercial: FUENTE ÚNICA (docs/COMMERCIAL_UPDATE_2.0.md §2 y brief aprobado
 * en docs/AI_HANDOFF.md). Portada, fichas /<id>, /cotizar, FAQ, Tommy, llms.txt y JSON-LD leen de
 * aquí. Sin dependencias: se puede importar en el cliente y en el servidor.
 *
 * Son precios de entrada en soles para alcances acotados; el alcance final va por escrito y no hay
 * compra automática. Para cambiar un monto, edítalo solo aquí.
 */
import type { OfferId } from './quoteOptions';

export const CATALOG_CURRENCY = 'PEN' as const;

export type PlanId = 'essential' | 'pro' | 'business';

export interface Plan {
  id: PlanId;
  name: string;
  amount: number;
  /** `true` = «S/899+»: el monto es el piso y sube según alcance. */
  orMore?: boolean;
}

export interface OfferPricing {
  plans: readonly [Plan, Plan, Plan];
  /** Servicio mensual opcional (solo X-Sales AI). */
  monthlyFrom?: number;
}

const plans = (essential: number, pro: number, business: number): OfferPricing['plans'] => [
  { id: 'essential', name: 'Essential', amount: essential },
  { id: 'pro', name: 'Pro', amount: pro },
  { id: 'business', name: 'Business', amount: business, orMore: true },
];

export const offerPricing: Record<OfferId, OfferPricing> = {
  'x-sales': { plans: plans(199, 499, 899), monthlyFrom: 69 },
  'x-quote': { plans: plans(149, 299, 599) },
  'x-studio': { plans: plans(79, 179, 349) },
  'web-express': { plans: plans(249, 449, 799) },
};

/**
 * Cómo se lee el precio de entrada en el modo tienda (tarjetas del catálogo): prefijo «Desde»
 * cuando el monto varía por pieza y nota corta a la derecha del monto.
 */
export const storeLabels: Record<OfferId, { from: boolean; note: string }> = {
  'x-sales': { from: false, note: '+ consumo según uso' },
  'x-quote': { from: false, note: 'pago único' },
  'x-studio': { from: true, note: 'por pieza' },
  'web-express': { from: false, note: 'pago único' },
};

/** Qué significa cada nivel. Sin cantidades inventadas: el detalle va en la propuesta escrita. */
export const planSummaries: Record<PlanId, string> = {
  essential: 'Alcance de entrada, tal como se describe en esta página.',
  pro: 'Más alcance que Essential, definido contigo por escrito antes de empezar.',
  business: 'Para operaciones más grandes: el monto final depende del alcance acordado.',
};

/** «S/1,250» (sin decimales). */
export const formatPen = (n: number): string =>
  `S/${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

/** «S/899+» para el nivel abierto. */
export const formatPlan = (p: Plan): string => `${formatPen(p.amount)}${p.orMore ? '+' : ''}`;

/** Precio «desde» de una oferta (su plan Essential). */
export const fromAmount = (id: OfferId): number => offerPricing[id].plans[0].amount;

export const formatFrom = (id: OfferId): string => formatPen(fromAmount(id));

/** Línea de texto plano para FAQ, Tommy y llms.txt: «Essential S/199 · Pro S/499 · Business S/899+». */
export const planLine = (id: OfferId): string =>
  offerPricing[id].plans.map((p) => `${p.name} ${formatPlan(p)}`).join(' · ');

/** Nota fija del servicio mensual de X-Sales AI (consumo aparte y aprobado). */
export const monthlyLine = (id: OfferId): string | null => {
  const m = offerPricing[id].monthlyFrom;
  return m
    ? `Servicio mensual desde ${formatPen(m)}; el consumo de IA y de la API de WhatsApp (Meta) se cotiza por uso y lo apruebas antes de contratar.`
    : null;
};

/** Aviso común a todo el catálogo. */
export const catalogPriceNotice =
  'Precios totales de entrada en soles para los alcances limitados descritos; incluyen los tributos aplicables. El monto y alcance final se confirman por escrito. Consumo de IA/WhatsApp y servicios de terceros se cotizan y aprueban antes de activarlos.';
