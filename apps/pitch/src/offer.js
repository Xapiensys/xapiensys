import { site } from '../../../src/lib/site.ts';
import { fromAmount } from '../../../src/lib/catalogPricing.ts';
import { combo, xmasPrices } from '../../../src/lib/promo.ts';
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
  benefit: 'Prepara presupuestos en 10 segundos sin armarlos en Word.',
  gift: 1,
};
const complete = [
  web,
  ai,
  pdf,
  {
    id: 'cash',
    price: 39,
    title: 'Control de caja y agenda diaria',
    benefit: 'Revisa lo que cobraste y las citas de mañana.',
    gift: 2,
  },
  {
    id: 'receipts',
    price: 49,
    title: 'Cobros y recibos por WhatsApp',
    benefit: 'Envía cada recibo sin volver a copiar los montos.',
    gift: 3,
  },
  {
    id: 'writing',
    price: 29,
    title: 'Guía para escribir con IA',
    benefit: 'Convierte una idea en instrucciones claras para redactar tus anuncios.',
    gift: 4,
  },
];
export function offerFor(c) {
  const entry = c.modo === '159';
  const items = entry ? [ai, pdf] : complete;
  const total = items.reduce((sum, item) => sum + item.price, 0);
  const price = entry ? xmasPrices.offers['x-sales'] : combo.price;
  const title = entry ? 'Asistente WhatsApp IA + cotizador PDF de regalo' : 'Combo completo';
  const message =
    'Hola, Xapiensys. Quiero reservar mi muestra gratis y sin adelanto para ' +
    c.negocio +
    ' (rubro: ' +
    c.rubro +
    '). Me interesa ' +
    (entry ? 'el asistente de WhatsApp con el cotizador PDF de regalo' : 'el combo completo') +
    ' de S/ ' +
    price +
    ' en un solo pago. ¿Qué fotos necesitan?';
  return {
    entry,
    items,
    total,
    price,
    title,
    href: 'https://wa.me/' + site.phone.whatsapp + '?text=' + encodeURIComponent(message),
  };
}
