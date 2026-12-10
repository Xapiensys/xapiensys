import { getCollection, type CollectionEntry } from 'astro:content';

export type Offer = CollectionEntry<'ofertas'>;

/** Todas las ofertas en orden de catálogo (insignia primero, luego el servicio base). */
export async function getOffers(): Promise<Offer[]> {
  return (await getCollection('ofertas')).sort((a, b) => a.data.order - b.data.order);
}

export const offerPath = (id: string): string => `/${id}`;

/** Enlace al formulario de cotización con el producto ya elegido. */
export const offerQuotePath = (id: string): string => `/cotizar?producto=${id}#solicitud`;

export const stageLabel: Record<Offer['data']['stage'], string> = {
  piloto: 'Piloto pagado',
  disponible: 'Disponible',
};

/** «US$249» o «S/350». */
export function formatPrice(price: Offer['data']['price']): string {
  const n = price.amount.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return price.currency === 'USD' ? `US$${n}` : `S/${n}`;
}
