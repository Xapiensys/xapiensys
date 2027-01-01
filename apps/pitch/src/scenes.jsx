import { Order } from './Order';
import { isFood } from './data';
import { Photo } from './Photo';
import { offerFor } from './offer';
import { useRef, useLayoutEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Mic,
  ScanLine,
  Grip,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  EllipsisVertical,
  MapPin,
  Clock3,
  ArrowUpRight,
  CheckCheck,
  SendHorizontal,
  Plus,
  Smile,
  Phone,
  BadgeCheck,
  Bot,
  Check,
  CalendarCheck,
  FileText,
  Download,
  Wallet,
  ArrowUp,
  ReceiptText,
  Lightbulb,
  Droplet,
  House,
  ShieldCheck,
  Gift,
  Sparkles,
  Globe,
} from 'lucide-react';
import { money, isQuote, isRent, sectors, starts } from './data';
const clamp = (n) => Math.max(0, Math.min(1, n));
const progress = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t, a, b) => (1 - Math.cos(Math.PI * progress(t, a, b))) / 2;
const emerge = (t, start, d = 0.48) => ({
  opacity: smooth(t, start, start + d),
  transform: 'translateY(' + (1 - smooth(t, start, start + d)) * 1.1 + 'em)',
});
const typing = (str, t, a, b) => str.slice(0, Math.floor(str.length * progress(t, a, b)));
const ease = [0.28, 0.76, 0.26, 1];
const points = [
  [
    [0, 74, 76],
    [1.12, 'search'],
    [3.3, 'search'],
    [4.05, 'go'],
    [4.46, 'go'],
    [5.2, 68, 68],
    [6.6, 'result'],
    [8, 'result'],
  ],
  [
    [0, 38, 57],
    [1.7, 58, 54],
    [3.7, 78, 57],
    [5.7, 69, 70],
    [7.1, 71, 56],
    [9, 'wa'],
    [10, 'wa'],
  ],
  [
    [0, 88, 72],
    [1.4, 'send'],
    [2.4, 'send'],
    [3.5, 87, 76],
    [6, 84, 57],
    [10, 91, 74],
    [14, 90, 70],
  ],
  [
    [0, 28, 48],
    [1.4, 'row'],
    [3.4, 'subtotal'],
    [5, 66, 65],
    [6.8, 'export'],
    [7.5, 'export'],
    [9, 89, 85],
  ],
];
const clicks = [[1.15, 4.07, 7.38], [9.32], [1.93], [1.55, 3.53, 7.03]];
function Pointer({ s, t }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current,
      root = el.parentElement;
    const frame = root.getBoundingClientRect();
    const measured = new Map();
    const { clientWidth: w, clientHeight: h } = root;
    function coords([, x, y]) {
      if (typeof x === 'number') return [(x * w) / 100, (y * h) / 100];
      if (measured.has(x)) return measured.get(x);
      const obj = root.querySelector('[data-point="' + x + '"]');
      if (!obj) return [0, 0];
      const r = obj.getBoundingClientRect();
      const xy = [
        ((r.left + r.width * (x === 'search' ? 0.16 : 0.5) - frame.left) * w) / frame.width,
        ((r.top + r.height * 0.55 - frame.top) * h) / frame.height,
      ];
      measured.set(x, xy);
      return xy;
    }
    function place(time) {
      const a = points[s];
      const i = a.findLastIndex((p) => p[0] <= time);
      const from = a[Math.max(0, i)],
        to = a[i + 1];
      if (!to) return coords(from);
      const [x, y] = coords(from),
        [u, v] = coords(to),
        p = smooth(time, from[0], to[0]);
      return [
        x + (u - x) * p,
        y + (v - y) * p - Math.sin(Math.PI * p) * Math.hypot(x - u, y - v) * 0.12,
      ];
    }
    const [x, y] = place(t);
    const trail = Array.from({ length: 4 }, (_, i) => place(t - (i + 1) * 0.032));
    el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    for (let i = 0; i < 4; i++) {
      const [u, v] = trail[i];
      el.children[i].style.transform = 'translate(' + (u - x) + 'px,' + (v - y) + 'px)';
    }
  }, [t, s]);
  const age = t - clicks[s].findLast((st) => t >= st);
  const fraction = Number.isNaN(age) ? 1 : clamp(age / 0.55);
  return (
    <div
      className="pointer"
      ref={ref}
      style={{
        opacity: 1 - smooth(t, clicks[s].at(-1) + 0.5, clicks[s].at(-1) + 1.3),
      }}
    >
      {[0.32, 0.23, 0.15, 0.07].map((n) => (
        <i key={n} style={{ opacity: n }} />
      ))}
      <span style={{ opacity: 1 - fraction, transform: 'scale(' + fraction + ')' }} />
      <svg
        viewBox="0 0 30 36"
        style={{
          transform: 'scale(' + (1 - 0.26 * Math.sin(Math.PI * clamp(fraction * 2))) + ')',
        }}
      >
        <path
          d="M2 2 L26 20 Q27 21 25 21 L15 21 L10 31 Q9 33 8 31 Z"
          fill="white"
          stroke="#141820"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
function Browser({ url, children }) {
  return (
    <div className="browser">
      <div className="browserBar">
        <div className="lights">
          <i />
          <i />
          <i />
        </div>
        <ChevronLeft />
        <ChevronRight />
        <RotateCw />
        <span>
          <LockKeyhole />
          {url}
        </span>
        <Plus />
        <EllipsisVertical />
      </div>
      <div className="browserBody">{children}</div>
    </div>
  );
}
function Google({ c, t }) {
  const query = c.servicio.toLocaleLowerCase('es-PE') + ' ' + c.distrito;
  const p = smooth(t, 4.15, 4.95);
  return (
    <Browser url={t < 4.2 ? 'google.com' : 'google.com/search'}>
      <div className="googleScene">
        <div className="googleTop">
          <span>Gmail</span>
          <span>Imágenes</span>
          <Grip />
          <b>A</b>
        </div>
        <div className="googleCenter" style={{ transform: 'translateY(' + (1 - p) * 25 + 'cqh)' }}>
          <div className="googleLogo" style={{ fontSize: 5.35 - p * 2.85 + 'em' }}>
            {Array.from('Google').map((char, i) => (
              <span
                key={i}
                style={{
                  color: ['#4285f4', '#ea4335', '#fbbc05', '#4285f4', '#34a853', '#ea4335'][i],
                }}
              >
                {char}
              </span>
            ))}
          </div>
          <div className={'searchBox ' + (t > 1.12 ? 'typing' : '')} data-point="search">
            <Search />
            <span>
              {typing(query, t, 1.24, 3.69)}
              {t > 1.1 && t < 4.13 && <i />}
            </span>
            <Mic />
            <ScanLine />
            <Search data-point="go" />
          </div>
          <div style={{ opacity: 1 - p }} className="lucky">
            <span>Buscar con Google</span>
            <span>Voy a tener suerte</span>
          </div>
        </div>
        <div className="results" style={emerge(t, 4.6)}>
          <div className="tabs">
            <b>Todo</b>
            <span>Imágenes</span>
            <span>Maps</span>
            <span>Videos</span>
            <span>Noticias</span>
            <span>Más</span>
          </div>
          <div className="resultItem">
            <div className="resultBrand">
              <div>
                <Photo c={c} />
              </div>
              <div>
                {c.negocio}
                <small>https://{c.dominio}</small>
              </div>
              <EllipsisVertical />
            </div>
            <div
              data-point="result"
              className="resultLink"
              style={{ textDecoration: t > 6.41 ? 'underline' : '' }}
            >
              {c.servicio} en {c.distrito} | {c.negocio}
            </div>
            <p>
              Consulta el precio de {c.servicio.toLowerCase()} en {c.distrito}. Escríbenos por
              WhatsApp y te confirmamos el horario al instante.
            </p>
            <div className="rating">
              <MapPin /> {c.distrito} <span>·</span> Resultado de ejemplo
            </div>
          </div>
        </div>
      </div>
    </Browser>
  );
}
function Web({ c, t, split }) {
  const scroll = smooth(t, 2.45, 5.85);
  return (
    <div className={'web ' + (split ? 'split' : '')}>
      <Browser url={c.dominio}>
        <div className="siteHeader">
          <strong>
            <span>{c.negocio[0]}</span>
            {c.negocio}
          </strong>
          <div>Inicio　　Servicios　　Horarios</div>
          <b>
            Contacto <ArrowUpRight />
          </b>
        </div>
        <div className="webScroll" style={{ transform: 'translateY(-' + scroll * 100 + '%)' }}>
          <div className="webHero">
            <div style={emerge(t, 0, 0.7)}>
              <small>
                <MapPin />
                {c.distrito}, Lima
              </small>
              <h2 className={c.servicio.length > 26 ? 'long' : ''}>{c.servicio}</h2>
              <p>
                Desde S/ {money(c.precio)}. Pregunta por WhatsApp y recibe una respuesta incluso
                fuera de horario.
              </p>
              <b>
                Consultar disponibilidad <ArrowUpRight />
              </b>
            </div>
            <div className="sitePhoto">
              <Photo c={c} />
            </div>
          </div>
          <div className="services">
            <div className="sitePhoto">
              <Photo c={c} index={1} />
              {c.foto3 && <Photo c={c} index={2} />}
            </div>
            <div>
              <h2>Nuestros servicios</h2>
              {[c.servicio, ...sectors[c.rubro].slice(1)].map((v, i) => (
                <div className="serviceRow" key={i}>
                  {v}
                  {i === 0 ? <strong>S/ {money(c.precio)}</strong> : <ArrowUpRight />}
                </div>
              ))}
              <div className="review">
                Contacto directo
                <p>Resuelve tus dudas por WhatsApp.</p>
              </div>
              <small>
                <MapPin />
                {c.distrito}, Lima <Clock3 /> Consulta los horarios
              </small>
            </div>
          </div>
        </div>
        <div className="wa" data-point="wa">
          <WhatsappIcon />
          WhatsApp
        </div>
      </Browser>
    </div>
  );
}
function WhatsappIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 1A10.94 10.94 0 0 0 2.53 17.4L1 23l5.73-1.5A11 11 0 1 0 12 1Zm0 2a9 9 0 1 1-4.56 16.77l-.35-.2-3.22.84.87-3.16-.23-.37A9 9 0 0 1 12 3Zm-3.8 4c-.38 0-1.7.91-1.7 2.72 0 2.18 3.14 6.3 7.3 7.5 1.94.56 3.48-.62 3.68-1.6.06-.27.17-.99-.03-1.1l-2.56-1.25c-.37-.17-.55-.14-.79.16l-1.01 1.19c-.17.2-.4.15-.7.02a8.12 8.12 0 0 1-3.38-3c-.27-.5.98-1.13.91-1.61l-1.1-2.7C8.7 7 8.45 7 8.2 7Z" />
    </svg>
  );
}
function Chat({ t, c }) {
  const order = /Ferret|Restaur|Comercio/.test(c.rubro);
  const noun = order ? 'pedido' : isQuote(c) ? 'visita técnica' : isRent(c) ? 'visita' : 'cita';
  const query =
    'Hola, ¿cuál es el precio de ' + c.servicio.toLowerCase() + '? ¿Tienen disponibilidad mañana?';
  const msgs = [
    [1.95, query],
    [
      3.45,
      '¡Hola! En ' + c.negocio + ' tenemos cupo mañana. El precio es S/ ' + money(c.precio) + '.',
    ],
    [5.7, 'Se sale un poco de mi presupuesto.'],
    [
      7.2,
      'Te entiendo. Ya incluye ' +
        (order
          ? 'la entrega en ' + c.distrito
          : isRent(c)
            ? 'el mantenimiento del edificio'
            : isQuote(c)
              ? 'materiales y mano de obra'
              : 'la evaluación y el seguimiento') +
        '. ¿A qué nombre y hora registro tu ' +
        noun +
        '?',
    ],
    [9.8, 'Soy Andrea. Mañana a las 10 am, por favor.'],
    [
      11.3,
      '¡Listo, Andrea! Tu ' +
        noun +
        ' quedó ' +
        (order ? 'confirmado' : 'confirmada') +
        ' para mañana a las 10 am.',
    ],
  ];
  const answering = msgs.some(([time], i) => i % 2 && t >= time - 1.5 && t < time);
  return (
    <div className="chatWrap">
      <div className="chat">
        <div className="chatHeader">
          <Photo c={c} />
          <div>
            <b>
              {c.negocio} <BadgeCheck />
            </b>
            <span>{answering ? 'escribiendo…' : 'Cuenta de empresa'}</span>
          </div>
          <Phone />
          <EllipsisVertical />
        </div>
        <div className="bubbles">
          <div className="botTag">
            <Bot /> Vendedor IA · 24/7
          </div>
          {msgs.map(
            ([time, body], i) =>
              t >= time && (
                <div
                  className={'bubble ' + (i % 2 ? 'reply' : '')}
                  style={emerge(t, time, 0.28)}
                  key={time}
                >
                  {body}
                  <small>
                    11:{i < 4 ? '44' : '45'} p. m. {i % 2 === 0 && <CheckCheck />}
                  </small>
                </div>
              ),
          )}
          {answering && (
            <div className="reply dots" style={{ opacity: 0.7 + 0.3 * Math.sin(t * 14) }}>
              •••
            </div>
          )}
        </div>
        <div className="write">
          <Plus />
          <span>
            <Smile />
            {t < 1.95 ? typing(query, t, 0.31, 1.84) : 'Mensaje'}
          </span>
          <b data-point="send">
            <SendHorizontal />
          </b>
        </div>
      </div>
      <div className="sale" style={emerge(t, 11.65)}>
        <div>
          <Check />
        </div>
        <div>
          Solicitud recibida a las 11:45 PM <small>mientras dormías</small>
        </div>
        <strong>+S/ {money(c.precio)}</strong>
      </div>
    </div>
  );
}
function Business({ t, c }) {
  const rent = isRent(c),
    quote = isQuote(c);
  const price = Number(c.precio);
  const total = rent ? price + 125.5 : price;
  const rows = rent
    ? [
        [House, 'Alquiler mensual', price],
        [Lightbulb, 'Luz · 135 kWh × S/ 0.70', 94.5],
        [Droplet, 'Agua · 10 m³ × S/ 3.10', 31],
      ]
    : quote
      ? [
          [FileText, 'Materiales · 12 partidas', price * 0.55],
          [Clock3, 'Mano de obra · 2 técnicos', price * 0.25],
          [ArrowUp, 'Margen · 20 % sobre venta', price * 0.2],
        ]
      : [
          [FileText, c.servicio, price],
          [CalendarCheck, 'Fecha reservada', 'Mañana, 10 am'],
          [Wallet, 'Estado de pago', 'Pendiente'],
        ];
  const title = rent ? 'Cobros y recibos' : 'Cotizador en PDF';
  const product = rent
    ? 'Recibo de alquiler'
    : quote
      ? 'Cotización de obra'
      : 'Cotización de servicio';
  return (
    <div className={'business ' + (rent ? 'rent' : '')}>
      <div className="bill">
        <h2>
          <ReceiptText />
          {title}
        </h2>
        <div className="billHeader">
          <small>{c.negocio}</small>
          <h3>{product}</h3>
          <span>
            {rent
              ? 'Dpto. 302 · ' + c.distrito
              : quote
                ? c.servicio
                : 'Andrea Rojas · ' + c.distrito}
          </span>
        </div>
        {rows.map(([Icon, k, v], i) => (
          <div
            key={i}
            className="billRow"
            style={emerge(t, i * 0.94 + 0.55)}
            data-point={i === 0 ? 'row' : ''}
          >
            <Icon />
            {k}
            <b>
              {typeof v === 'number'
                ? 'S/ ' + money(v * smooth(t, i * 0.94 + 0.55, i * 0.94 + 1.4))
                : v}
            </b>
          </div>
        ))}
        <div className="billSum" data-point="subtotal">
          Total <strong>S/ {money(total * smooth(t, 3.25, 4.2))}</strong>
        </div>
        <div className="billBtn" data-point="export">
          {t >= 7.05 ? (
            <>
              <Check />
              {rent ? 'Recibo enviado' : quote ? 'PDF exportado' : 'Solicitud registrada'}
            </>
          ) : rent ? (
            <>
              <WhatsappIcon />
              Enviar por WhatsApp
            </>
          ) : quote ? (
            <>
              <Download />
              Exportar PDF
            </>
          ) : (
            <>
              <CalendarCheck />
              Guardar en caja y agenda
            </>
          )}
        </div>
      </div>
      <div className="insight">
        {rent ? (
          <>
            <h2>Cobra sin hacer cuentas a mano.</h2>
            <p>Suma luz, agua y alquiler. Envía el recibo por WhatsApp.</p>
            <div className="miniChat">
              <b>
                <WhatsappIcon /> Andrea · Dpto. 302
              </b>
              <div style={emerge(t, 7.08)}>
                <FileText /> Recibo del mes.pdf <br />
                Total a pagar · S/ {money(total)}
                <CheckCheck />
              </div>
            </div>
          </>
        ) : quote ? (
          <>
            <h2>Cotizaciones listas en 10 segundos.</h2>
            <p>Suma materiales, mano de obra y margen sin abrir Word.</p>
            <div className="pdf" style={emerge(t, 7.06)}>
              <b>{c.negocio}</b>
              <small>COTIZACIÓN　/　0042</small>
              {rows.map(([, k, v]) => (
                <div key={k}>
                  {k}
                  <strong>S/ {money(v)}</strong>
                </div>
              ))}
              <b>Total　 S/ {money(price)}</b>
            </div>
            {t < 7 && (
              <div className="counter">
                {Math.floor(t)} s <small>de 10 segundos</small>
              </div>
            )}
          </>
        ) : (
          <>
            <h2>Caja y agenda al día.</h2>
            <p>Revisa la solicitud antes de confirmar el cobro.</p>
            <div className="finance">
              <small>
                <Wallet /> Importe pendiente
              </small>
              <b>S/ {money(price * smooth(t, 7.1, 8.25))}</b>
              <div>
                {[35, 26, 39, 56, 47, 60, 82, 72, 100].map((n, i) => (
                  <i
                    key={i}
                    style={{
                      height: n * smooth(t, i * 0.18 + 1, i * 0.18 + 2.3) + '%',
                    }}
                  />
                ))}
              </div>
              <span style={emerge(t, 7.27)}>
                <CalendarCheck /> Mañana · 10 am　 Andrea
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
const receiptIcons = {
  web: Globe,
  ai: WhatsappIcon,
  pdf: FileText,
  cash: Wallet,
  receipts: ReceiptText,
  writing: Sparkles,
};
function Offer({ c }) {
  const { entry, title, items, total, price, href, active } = offerFor(c);
  return (
    <section
      key={c.modo}
      className={'proposal ' + (entry ? 'entry' : '')}
      aria-label="Propuesta comercial"
      tabIndex={0}
    >
      <div className="proposalLayout">
        <header className="proposalHeading">
          <span>{title}</span>
          <h2>
            Para <em>{c.negocio}</em>
          </h2>
        </header>
        <ul className="receipt" aria-label="Qué incluye">
          {items.map((item) => {
            const Icon = receiptIcons[item.id];
            return (
              <li key={item.id}>
                <span className={'itemIcon benefit-' + item.id}>
                  <Icon />
                </span>
                <div className="itemText">
                  <h3>
                    {active && item.gift && (
                      <span className="giftLabel">
                        <Gift />
                        Regalo {item.gift}
                      </span>
                    )}
                    {item.title}
                  </h3>
                  <p>{item.benefit}</p>
                </div>
                <div className="itemPrice">
                  {active ? <s>S/ {item.price}</s> : <>S/ {item.price}</>}
                  {active && item.gift && <span className="free">GRATIS</span>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="pricePanel">
          {active && (
            <div className="anchor">
              Valor regular <s>S/ {total}</s>
            </div>
          )}
          <h3>{active ? 'Pago único de instalación' : 'Precio de entrada'}</h3>
          <div className="bigPrice">
            <span>S/</span> {price}
          </div>
          <div className="daily">
            {entry
              ? active
                ? 'Asistente y cotizador PDF. Web aparte.'
                : 'Asistente. Web aparte.'
              : active
                ? 'Web con dominio por 1 año y asistente.'
                : 'Web y asistente. Dominio aparte.'}{' '}
            IA y WhatsApp según consumo. {active ? 'Hasta el 10 de enero de 2027.' : ''}
          </div>
          <div className="trustSeal">
            <strong>
              <ShieldCheck /> S/ 0 DE ADELANTO
            </strong>
            <p>
              Primero armamos la muestra real con tu marca y tus fotos.{' '}
              <b>Pagas recién cuando la ves funcionando.</b>
            </p>
          </div>
          <div className="reservation">
            <p>
              <CalendarCheck />{' '}
              {isFood(c)
                ? 'Envía tu carta y dos zonas de reparto. Carrito a cotizar.'
                : 'Solicita tu muestra sin adelanto.'}
            </p>
            {c.demo && (
              <a className="demoLink" href={c.demo} target="_blank" rel="noopener">
                <Globe />
                <span>Ver la página de {c.negocio}</span>
                <span aria-hidden="true">→</span>
              </a>
            )}
            <a href={href} target="_blank" rel="noopener noreferrer">
              <WhatsappIcon />
              <span>Reservar mi muestra gratis por WhatsApp</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
export function Stage({ c, t, scene: s, pause }) {
  const local = t - starts[s];
  return (
    <div className={'stage s' + s}>
      <motion.div
        key={isFood(c) && s >= 1 && s <= 3 ? 'food' : s === 2 ? 1 : s}
        className="shot"
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease }}
      >
        {s === 0 && <Google c={c} t={local} />}
        {isFood(c) && s >= 1 && s <= 3 ? (
          <Order key={c.servicio + c.precio} c={c} t={t} scene={s} pause={pause} />
        ) : (
          <>
            {(s === 1 || s === 2) && <Web c={c} t={t - 8} split={s === 2} />}
            {s === 2 && <Chat c={c} t={local} />}
            {s === 3 && <Business c={c} t={local} />}
          </>
        )}
        {s === 4 && <Offer c={c} />}
        {(s === 0 || (!isFood(c) && s < 4)) && <Pointer s={s} t={local} />}
      </motion.div>
    </div>
  );
}
