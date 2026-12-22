/**
 * Campaña de Navidad y Año Nuevo: FUENTE ÚNICA (portada, franja superior, tarjetas, fichas y Tommy
 * leen de aquí). Sin dependencias de servidor: se puede importar en el cliente.
 *
 * Precio de referencia («antes»): siempre el precio de lista que el propio sitio publica
 * (catalogPricing.ts para las ofertas y `price` de cada app en src/content/productos). Nunca se
 * escribe a mano, para que el precio tachado sea real y verificable (Código de Protección al
 * Consumidor). Los precios de Navidad de abajo los aprobó Jefferson el 2026-12-10 (−20 % aprox.).
 *
 * Después de `endsAt` todo vuelve solo a los precios de lista en el siguiente build: hay que
 * redesplegar el 11 de enero (o antes) para retirar la campaña del HTML publicado.
 */
import { fromAmount } from './catalogPricing';
import type { OfferId } from './quoteOptions';

export const combo = {
  price: 299,
  /** Último instante de validez, hora de Lima. */
  endsAt: '2027-01-10T23:59:59-05:00',
  endLabel: '10 de enero',
  /** Ofertas del catálogo que entran al combo (por su plan Essential). */
  offers: ['x-sales', 'web-express'] as const satisfies readonly OfferId[],
  /** Oferta que el bono entrega como app (X-Quote) y apps propias del bono, por id de contenido. */
  bonusOffer: 'x-quote' as const satisfies OfferId,
  bonusApps: ['casero', 'dharma', 'prompta'] as const,
  // TODO(xapiensys): cuántas conversaciones trae el paquete inicial de X-Sales AI y cuánto dura el
  // acceso VIP del bono. Mientras no estén definidos, el copy no da cifras ni plazos.
} as const;

/** Precios de Navidad por separado (plan Essential de cada oferta y acceso a cada app). */
export const xmasPrices = {
  offers: { 'x-sales': 159, 'web-express': 199, 'x-quote': 119, 'x-studio': 59 } satisfies Record<
    OfferId,
    number
  >,
  // Dharma no entra: tiene su propia oferta (Acceso Fundador, en su ficha de contenido).
  apps: { casero: 39, prompta: 19 } as Record<string, number>,
} as const;

export const isComboActive = (now: Date = new Date()): boolean =>
  now.getTime() <= new Date(combo.endsAt).getTime();

/** Precio de Navidad de una oferta, o `null` si la campaña ya terminó. */
export const xmasOfferPrice = (id: OfferId): number | null =>
  isComboActive() ? xmasPrices.offers[id] : null;

/** Precio de Navidad de una app (por id de contenido), o `null` sin campaña o sin precio. */
export const xmasAppPrice = (id: string): number | null =>
  isComboActive() ? (xmasPrices.apps[id] ?? null) : null;

/** Porcentaje de descuento redondeado («20»). */
export const discountPct = (regular: number, now: number): number =>
  Math.round((1 - now / regular) * 100);

export interface ComboLine {
  /** id de oferta o de app (para descripciones e íconos). */
  id: string;
  name: string;
  amount: number;
}

/**
 * Desglose del valor por separado a precio de lista. `apps` llega desde la colección de productos
 * (precio de cada app); `names` traduce los ids de oferta a su nombre comercial.
 */
export function comboBreakdown(
  names: Record<OfferId, string>,
  apps: readonly ComboLine[],
): { lines: ComboLine[]; total: number } {
  const lines: ComboLine[] = [
    ...combo.offers.map((id) => ({ id, name: names[id], amount: fromAmount(id) })),
    { id: combo.bonusOffer, name: names[combo.bonusOffer], amount: fromAmount(combo.bonusOffer) },
    ...apps,
  ];
  return { lines, total: lines.reduce((sum, l) => sum + l.amount, 0) };
}

/** «S/ 299» o «S/ 19.90», con espacio no separable: el monto nunca queda partido entre dos líneas. */
export const formatSoles = (n: number): string => {
  const decimals = Number.isInteger(n) ? 0 : 2;
  return `S/\u00a0${n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
};
