/**
 * Combo de Navidad y Año Nuevo: FUENTE ÚNICA (portada, franja superior y Tommy leen de aquí).
 * Sin dependencias de servidor: se puede importar en el cliente.
 *
 * El «valor por separado» NO se escribe a mano: es la suma de los precios de lista que el propio
 * sitio publica (catalogPricing.ts para las ofertas y `price` de cada app en src/content/productos),
 * para que el precio de referencia sea verificable (Código de Protección al Consumidor).
 *
 * Después de `endsAt` la portada vuelve sola al hero de siempre en el siguiente build: hay que
 * redesplegar el 11 de enero (o antes) para retirar la oferta del HTML publicado.
 */
import { fromAmount } from './catalogPricing';
import type { OfferId } from './quoteOptions';

export const combo = {
  price: 300,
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

export const isComboActive = (now: Date = new Date()): boolean =>
  now.getTime() <= new Date(combo.endsAt).getTime();

export interface ComboLine {
  name: string;
  amount: number;
}

/**
 * Desglose del valor por separado. `apps` llega desde la colección de productos (precio de cada
 * app); `names` traduce los ids de oferta a su nombre comercial.
 */
export function comboBreakdown(
  names: Record<OfferId, string>,
  apps: readonly ComboLine[],
): { lines: ComboLine[]; total: number } {
  const lines: ComboLine[] = [
    ...combo.offers.map((id) => ({ name: names[id], amount: fromAmount(id) })),
    { name: names[combo.bonusOffer], amount: fromAmount(combo.bonusOffer) },
    ...apps,
  ];
  return { lines, total: lines.reduce((sum, l) => sum + l.amount, 0) };
}

/** «S/ 300» con espacio no separable: el monto nunca queda partido entre dos líneas. */
export const formatSoles = (n: number): string =>
  `S/ ${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
