import { getCollection, type CollectionEntry } from 'astro:content';
import { formatFrom } from './catalogPricing';
import { offerOptions, type OfferId } from './quoteOptions';

export type Offer = CollectionEntry<'ofertas'>;

const isOfferId = (id: string): id is OfferId => offerOptions.some((o) => o.value === id);

/**
 * Todas las ofertas en orden de catálogo. Falla el build si una oferta no tiene precio en
 * `catalogPricing.ts` o si su `description` cita un monto distinto al de la fuente única.
 */
export async function getOffers(): Promise<Offer[]> {
  const offers = (await getCollection('ofertas')).sort((a, b) => a.data.order - b.data.order);
  for (const o of offers) {
    if (!isOfferId(o.id)) throw new Error(`Oferta sin precio en catalogPricing.ts: ${o.id}`);
    const cited = o.data.description.match(/S\/[\d,]+/g) ?? [];
    if (cited.some((c) => c !== formatFrom(o.id as OfferId))) {
      throw new Error(
        `La description de ${o.id} cita ${cited.join(', ')}; el precio vigente es ${formatFrom(o.id)}.`,
      );
    }
  }
  return offers;
}

/** Id tipado de una oferta (validado en `getOffers`). */
export const offerId = (offer: Offer): OfferId => offer.id as OfferId;

export const offerPath = (id: string): string => `/${id}`;

/** Ancla de la tabla de planes en la ficha de cada oferta. */
export const offerPlansPath = (id: string): string => `/${id}#planes`;

/** Enlace al formulario de cotización con el producto ya elegido. */
export const offerQuotePath = (id: string): string => `/cotizar?producto=${id}#solicitud`;
