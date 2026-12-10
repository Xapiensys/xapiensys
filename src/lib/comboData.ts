/**
 * Datos del combo que dependen del contenido (nombres de ofertas y precios de las apps).
 * Solo build/servidor: usa astro:content. La config pura está en promo.ts.
 */
import { getOffers, offerId } from './ofertas';
import { getProducts } from './productos';
import { combo, comboBreakdown, type ComboLine } from './promo';
import type { OfferId } from './quoteOptions';

export async function getComboData() {
  const [offers, products] = await Promise.all([getOffers(), getProducts()]);
  const names = Object.fromEntries(offers.map((o) => [offerId(o), o.data.name])) as Record<
    OfferId,
    string
  >;
  const apps: ComboLine[] = combo.bonusApps.map((id) => {
    const p = products.find((x) => x.id === id);
    if (!p?.data.price) throw new Error(`El combo incluye la app ${id}, pero no tiene precio.`);
    return { id, name: p.data.name, amount: p.data.price };
  });
  return { names, ...comboBreakdown(names, apps) };
}
