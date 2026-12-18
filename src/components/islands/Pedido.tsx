import { useState, useRef, useEffect } from 'preact/hooks';
import { ticket, zones } from '@/lib/order';
import { instrument } from '@/lib/sonido';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import './pedido.css';

export default function Pedido() {
  const [n, count] = useState(2),
    [z, zone] = useState(1),
    [sound, toggle] = useState(false);
  const player = useRef(instrument());
  const bill = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!bill.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        document.body.classList.toggle('viewing-order', !!entry?.isIntersecting);
      },
      { rootMargin: '-80px 0px 0px 0px' },
    );
    observer.observe(bill.current);
    return () => {
      observer.disconnect();
      document.body.classList.remove('viewing-order');
    };
  }, []);
  useEffect(() => () => player.current.close(), []);
  const sale = ticket(59, n, z);
  const change = (delta: number) => {
    count(n + delta);
    if (sound) player.current.play(delta * 2);
  };
  return (
    <section class="brasas" id="pedido" aria-labelledby="brasas-title">
      <div class="brasas-art">
        <img
          src="/pitch-assets/brasa.webp"
          alt="Pollo a la brasa con papas y ensalada, imagen ilustrativa"
          loading="lazy"
          width="1672"
          height="936"
        />
        {Array.from({ length: 12 }, (_, i) => (
          <i
            aria-hidden="true"
            key={i}
            style={{ left: 12 + i * 7 + '%', animationDelay: -i * 1.37 + 's' }}
          />
        ))}
        <div class="brasas-copy">
          <span>DEMO INTERACTIVA　/　POLLERÍA</span>
          <h2 id="brasas-title">
            De la carta
            <br />
            al WhatsApp.
          </h2>
          <p>Cambia una bebida. Mira qué mensaje recibe el negocio antes de confirmar.</p>
        </div>
      </div>
      <div class="brasas-bill" ref={bill}>
        <div class="brasas-top">
          <span>PEDIDO DE PRUEBA</span>
          <button
            type="button"
            aria-pressed={sound}
            onClick={() => {
              toggle(!sound);
              if (!sound) player.current.play();
              else player.current.close();
            }}
          >
            {sound ? '♫ Sonido activo' : '♪ Activar sonido'}
          </button>
        </div>
        <div class="br-line">
          Pollo a la brasa <b>{sale.meal}</b>
        </div>
        <div class="br-line">
          Gaseosa{' '}
          <div class="br-step">
            <button
              type="button"
              aria-label="Quitar una gaseosa"
              disabled={!n}
              onClick={() => change(-1)}
            >
              −
            </button>
            {n}
            <button
              type="button"
              aria-label="Agregar una gaseosa"
              disabled={n === 9}
              onClick={() => change(1)}
            >
              +
            </button>
          </div>
          <b>{sale.extras}</b>
        </div>
        <div class="br-line">
          Entrega <b>{sale.delivery}</b>
        </div>
        <div class="br-zones" role="group" aria-label="Forma de entrega">
          {zones.map((x, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === z}
              onClick={() => {
                zone(i);
                if (sound) player.current.play(i * 2);
              }}
            >
              {x.label}
            </button>
          ))}
        </div>
        <div class="br-line br-total">
          Total <strong key={sale.total}>{sale.total}</strong>
        </div>
        <div class="br-msg" aria-live="polite">
          <b>Mensaje preparado</b>
          {sale.message}. ¿Me confirman disponibilidad y tiempo?
        </div>
        <a
          href={buildWhatsAppUrl({
            intent: 'demo',
            topic:
              'pedidos para pollería. Quiero una muestra sin adelanto con mi propia carta. ¿Qué fotos y zonas de reparto necesitan?',
          })}
          target="_blank"
          rel="noopener noreferrer"
          data-track="whatsapp_click"
          data-track-location="demo_pollo"
        >
          Pedir mi muestra por WhatsApp
        </a>
        <small>
          Precios ficticios. Solo se abre una consulta a Xapiensys. El carrito y las integraciones
          se cotizan según el alcance.
        </small>
      </div>
    </section>
  );
}
