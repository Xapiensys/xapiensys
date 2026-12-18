// Una misma cuenta de demostración para la web y la cinemática. Importes en céntimos.
export const zones = [
  { label: 'Recojo', fee: 0 },
  { label: 'Zona A', fee: 500 },
  { label: 'Zona B', fee: 800 },
] as const;
export function ticket(price: number, drinks: number, zone: number, dish = 'Pollo a la brasa') {
  const delivery = zones[zone];
  if (
    !delivery ||
    !Number.isInteger(drinks) ||
    drinks < 0 ||
    drinks > 9 ||
    !Number.isFinite(price) ||
    price <= 0
  )
    throw Error('Revisa el pedido.');
  const meal = Math.round(price * 100);
  const soles = (cents: number) =>
    'S/ ' + (cents / 100).toLocaleString('es-PE', { maximumFractionDigits: 2 });
  const total = soles(meal + drinks * 600 + delivery.fee);
  const beverages = drinks === 1 ? '1 gaseosa' : drinks + ' gaseosas';
  return {
    total,
    beverages,
    meal: soles(meal),
    extras: soles(drinks * 600),
    delivery: soles(delivery.fee),
    message: [
      dish,
      drinks ? beverages : 'Sin bebidas',
      delivery.label + ' (' + soles(delivery.fee) + ')',
      'Total ' + total,
    ].join(' · '),
  };
}
