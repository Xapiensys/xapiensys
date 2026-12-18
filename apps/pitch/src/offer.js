import { site } from '../../../src/lib/site.ts';
import { fromAmount } from '../../../src/lib/catalogPricing.ts';
import { combo, xmasPrices, isComboActive } from '../../../src/lib/promo.ts';
const web = {
  id: 'web',
  price: fromAmount('web-express'),
  title: 'Página web oficial + dominio .com propio',
  benefit: 'Muestra tus servicios y precios en un solo enlace.',
};
const ai = {
  id: 'ai',
  price: fromAmount('x-sales'),
  title: 'Vendedor IA en tu WhatsApp 24/7',
  benefit: 'Responde al instante antes de que se vayan a la competencia.',
};
const pdf = {
  id: 'pdf',
  price: fromAmount('x-quote'),
  title: 'Cotizador rápido en PDF con tu logo',
  benefit: 'Prepara presupuestos con tu marca.',
  gift: 1,
};
const complete = [
  web,
  ai,
  pdf,
  {
    id: 'cash',
    price: 39,
    title: 'Dharma · agenda y finanzas',
    benefit: 'Revisa lo que cobraste y las citas de mañana.',
    gift: 2,
  },
  {
    id: 'receipts',
    price: 49,
    title: 'Casero · control de alquileres',
    benefit: 'Organiza alquileres y calcula servicios por habitación.',
    gift: 3,
  },
  {
    id: 'writing',
    price: 29,
    title: 'Prompta · escritura con IA',
    benefit: 'Convierte una idea en instrucciones claras para redactar tus anuncios.',
    gift: 4,
  },
];
export function offerFor(c) {
  const entry = c.modo === '159';
  const active = isComboActive();
  const items = entry
    ? active
      ? [ai, pdf]
      : [ai]
    : active
      ? complete
      : [{ ...web, title: 'Web Express · página de presentación' }, ai];
  const total = items.reduce((sum, item) => sum + item.price, 0);
  const price = !active
    ? entry
      ? ai.price
      : total
    : entry
      ? xmasPrices.offers['x-sales']
      : combo.price;
  const title = entry
    ? active
      ? 'Asistente WhatsApp IA + cotizador PDF de regalo'
      : 'Asistente WhatsApp IA'
    : active
      ? 'Combo completo'
      : 'Web Express y X-Sales AI';
  const message =
    'Hola, Xapiensys. Quiero reservar mi muestra gratis y sin adelanto para ' +
    c.negocio +
    ' (rubro: ' +
    c.rubro +
    '). Me interesa ' +
    (entry
      ? active
        ? 'el asistente de WhatsApp con el cotizador PDF de regalo'
        : 'el asistente de WhatsApp'
      : active
        ? 'el combo completo'
        : 'la web y el asistente') +
    ' de S/ ' +
    price +
    ' más consumo de IA y WhatsApp. ' +
    (['Pollería', 'Restaurante'].includes(c.rubro)
      ? '¿Les paso mi carta y las zonas de reparto?'
      : '¿Qué fotos necesitan?');
  return {
    active,
    entry,
    items,
    total,
    price,
    title,
    href: 'https://wa.me/' + site.phone.whatsapp + '?text=' + encodeURIComponent(message),
  };
}
