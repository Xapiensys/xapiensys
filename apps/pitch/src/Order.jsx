import { useState } from 'react';
import { ticket, zones } from '../../../src/lib/order.ts';
import { Photo } from './Photo';
import './order.css';

export function Order({ c, t, scene, pause }) {
  const [override, choose] = useState(null);
  const [zone, select] = useState(1);
  const drinks = override ?? 1;
  const sale = ticket(
    Number(c.precio),
    scene === 3 ? drinks : 1,
    scene === 3 ? zone : 1,
    c.servicio,
  );
  const before = ticket(Number(c.precio), 2, 1, c.servicio);
  const messages = [
    [18, '¿Me mandas ' + c.servicio.toLowerCase() + ' con dos gaseosas? Estoy en la zona A.'],
    [21, 'Con reparto de S/ 5 serían ' + before.total + '. ¿Lo confirmas?'],
    [25, '¡Cambio! Mejor una sola gaseosa.'],
    [27, 'Listo. Una gaseosa y reparto. El total baja a ' + sale.total + '.'],
    [30, 'El local confirmará disponibilidad, tiempo y pago.'],
  ];
  return (
    <div className={'food-frame phase' + scene}>
      <div className="food-image">
        <Photo c={c} />
        <div>
          <small>
            {c.negocio} · {c.distrito}
          </small>
          <h2>{c.servicio}</h2>
          <strong>{sale.meal}</strong>
        </div>
      </div>
      <div className="food-details" key={scene}>
        {scene === 1 ? (
          <>
            <small>CARTA DIGITAL　/　01</small>
            <h2>¿Qué le agregamos?</h2>
            <p>
              Dos gaseosas <strong>S/ 12</strong>
            </p>
            <p>
              Reparto · Zona A <strong>S/ 5</strong>
            </p>
            <p className="food-total">
              Total <strong>{before.total}</strong>
            </p>
            <small>Precios de ejemplo · recojo o delivery</small>
          </>
        ) : scene === 2 ? (
          <>
            <small>WhatsApp　/　Pedido de ejemplo</small>
            {messages.map(
              ([at, msg], i) =>
                t >= at && (
                  <div className={i % 2 && i !== 4 ? 'response' : 'query'} key={i}>
                    {msg}
                  </div>
                ),
            )}
          </>
        ) : (
          <>
            <small>PRUEBA EL TOTAL　/　SIN COBROS</small>
            <h2>Tu turno</h2>
            <p>
              Gaseosas · S/ 6 c/u{' '}
              <span>
                <button
                  aria-label="Quitar una gaseosa"
                  disabled={!drinks}
                  onClick={() => {
                    pause();
                    choose(drinks - 1);
                  }}
                >
                  −
                </button>{' '}
                {drinks}{' '}
                <button
                  aria-label="Agregar una gaseosa"
                  disabled={drinks === 9}
                  onClick={() => {
                    pause();
                    choose(drinks + 1);
                  }}
                >
                  +
                </button>
              </span>
            </p>
            <div className="food-zones">
              {zones.map((z, i) => (
                <button
                  key={i}
                  aria-pressed={zone === i}
                  onClick={() => {
                    pause();
                    select(i);
                  }}
                >
                  {z.label}
                </button>
              ))}
            </div>
            <p className="food-total" aria-live="polite">
              Total <strong>{sale.total}</strong>
            </p>
            <div className="response" aria-live="polite">
              {sale.message}
            </div>
            <small>Pendiente de confirmación y pago · Pulsa ▶ para continuar.</small>
          </>
        )}
      </div>
    </div>
  );
}
