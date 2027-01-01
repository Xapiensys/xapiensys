import { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, MotionConfig } from 'framer-motion';
import {
  FolderOpen,
  Maximize,
  Minimize,
  Share2,
  Volume2,
  VolumeX,
  MapPin,
  Clock3,
  Play,
  SlidersHorizontal,
  Globe,
  Building2,
  Keyboard,
  X,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Check,
  Link2,
  Sparkles,
  LoaderCircle,
  MonitorSmartphone,
} from 'lucide-react';
import {
  art,
  clean,
  domainFor,
  samplePrice,
  fmt,
  fromUrl,
  linkFor,
  photos,
  labelsFor,
  sameBusiness,
  isFood,
  sectors,
  starts,
} from './data';
import { sound, chime } from './sound';
import { Photo, useClientPhotos } from './Photo';
import { offerFor } from './offer';
import { Stage } from './scenes';
import '@fontsource-variable/inter/index.css';
import './style.css';
import './scenes.css';
import './offer.css';

const team = document.querySelector('meta[name="pitch-audience"]')?.content === 'equipo';
function Brand() {
  const logo = (
    <>
      <img src="/logo.svg" alt="" />
      Xapiensys
    </>
  );
  return team ? (
    <a
      href="/equipo"
      className="brand flex items-center"
      aria-label="Volver a Equipo"
      title="Volver a Equipo"
    >
      {logo}
    </a>
  ) : (
    <span className="brand flex items-center">{logo}</span>
  );
}
function Icon({ label, children, ...props }) {
  return (
    <button className="icon" aria-label={label} title={label} {...props}>
      {children}
    </button>
  );
}

/** La página web del negocio, siempre a un toque desde su pitch. */
function SiteLink({ c, className }) {
  return (
    c.demo && (
      <a
        className={className}
        href={c.demo}
        target="_blank"
        rel="noopener"
        aria-label="Ver tu página web"
        title="Ver tu página web"
      >
        <MonitorSmartphone />
        <span>Ver tu página</span>
      </a>
    )
  );
}

function Cover({ c, start, modal }) {
  const scenes = labelsFor(c);
  return (
    <motion.div
      className={'cover' + (isFood(c) ? ' food-cover' : '')}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}

      transition={{ duration: 0.28 }}
    >
      <div className="vista" />
      <div className="pin" aria-label={c.distrito + ', Lima'}>
        <div>
          <MapPin size={16} />
          {c.distrito}, Lima
        </div>
        <span />
        <i />
      </div>
      <main className="intro">
        <div className="eyebrow flex items-center">
          <i />
          Presentación personalizada
        </div>
        <h1>
          {isFood(c) ? 'Tu carta.' : 'Tu negocio en'}
          <br />
          <span>{isFood(c) ? 'Un pedido claro.' : 'piloto automático.'}</span>
        </h1>
        <div className="details flex items-center">
          <span>
            <Building2 />
            {c.negocio}
          </span>
          <i />
          <span>
            <Globe />
            {c.dominio}
          </span>
        </div>
        <div className="actions flex items-center">
          <button className="primary flex items-center" onClick={() => start(0, true)}>
            <Play fill="currentColor" size={19} />
            Iniciar cinemática
          </button>
          <SiteLink c={c} className="secondary flex items-center" />
          <span className="flex items-center gap-2">
            <Clock3 size={16} />
            42 segundos
          </span>
        </div>
      </main>
      <section className="story">
        <div className="storyHead flex items-center">
          Escenas <i />
          <span>05</span>
        </div>
        <div className="cards">
          {scenes.map((s, i) => (
            <button key={s} onClick={() => start(starts[i])} className={'card card' + i}>
              {i === 1 ? <Photo c={c} decorative /> : <img src={art[i]} alt="" />}
              <div className="shade" />
              <span className="num">0{i + 1}</span>
              <span className="cardPlay">
                <Play size={13} fill="currentColor" />
              </span>
              <strong>{s}</strong>
            </button>
          ))}
        </div>
      </section>
      <footer className="flex items-center justify-between">
        {team && (
          <button onClick={() => modal('config')}>
            <SlidersHorizontal />
            Configurar cliente
          </button>
        )}
        <button onClick={() => modal('keys')}>
          <Keyboard />
          Atajos de teclado
        </button>
      </footer>
    </motion.div>
  );
}

function Config({ c, save, close }) {
  const [form, set] = useState(c);
  const low = offerFor({ ...form, modo: '159' }),
    full = offerFor({ ...form, modo: '299' });
  const [features, featuresSet] = useState({});
  const [pending, busy] = useState('');
  const [error, warn] = useState('');

  useEffect(() => {
    fetch('/api/pitch/fotos')
      .then((r) => r.json())
      .then(featuresSet)
      .catch(() => {});
  }, []);
  function change(k, v) {
    const next = { ...form, [k]: v };
    if (k === 'negocio' && /poller[ií]a|pollo a la brasa/i.test(v) && form.rubro !== 'Pollería') {
      next.rubro = 'Pollería';
      if (form.servicio === sectors[form.rubro][0]) next.servicio = sectors[next.rubro][0];
      if (form.precio === samplePrice(form.rubro)) next.precio = samplePrice(next.rubro);
    }
    if (k === 'rubro' && form.servicio === sectors[form.rubro][0]) next.servicio = sectors[v][0];
    if (k === 'rubro' && form.precio === samplePrice(form.rubro)) next.precio = samplePrice(v);
    if (k === 'negocio' && form.dominio === domainFor(form.negocio)) next.dominio = domainFor(v);
    if (k === 'negocio' && /san isidro|miraflores/i.test(v))
      next.distrito = /san isidro/i.test(v) ? 'San Isidro' : 'Miraflores';
    set(next);
  }
  async function enhance(k) {
    busy(k);
    warn('');
    try {
      const res = await fetch('/api/pitch/fotos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: form[k].trim() }),
      });
      if (!res.ok)
        throw Error(
          res.status === 401
            ? 'Vuelve a iniciar sesión en el panel del equipo.'
            : res.status === 429
              ? 'Límite de mejoras alcanzado. Inténtalo más tarde.'
              : 'No se pudo mejorar la imagen. Verifica la URL pública HTTPS y tu cuenta de fal.ai.',
        );
      const { url } = await res.json();
      change(k, url);
    } catch (e) {
      warn(e.message);
    } finally {
      busy('');
    }
  }
  function field(k, label, attrs = {}, options) {
    const props = {
      required: true,
      name: k,
      value: form[k],
      onChange: (e) => change(k, e.target.value),
    };
    return (
      <label>
        {label}
        {options ? (
          <select {...props}>
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input maxLength={80} pattern=".*\S.*" {...props} {...attrs} />
        )}
      </label>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // La web enlazada es de un negocio: no viaja en el pitch de otro.
        save(clean({ ...form, demo: sameBusiness(form.negocio, c.negocio) ? c.demo : '' }));
      }}
    >
      <fieldset disabled={!!pending}>
        <label className="modeSwitch">
          <span>
            Modo Entrada Baja (S/ {low.price})
            <small>
              {form.modo === '159'
                ? low.title
                : full.title + ' de S/ ' + full.price + (full.active ? ' con cuatro regalos' : '')}
            </small>
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-label={'Modo Entrada Baja (S/ ' + low.price + ')'}
            checked={form.modo === '159'}
            onChange={(e) => change('modo', e.target.checked ? '159' : '299')}
          />
        </label>
        <div className="fields">
          {field('negocio', 'Nombre del negocio', {
            autoComplete: 'off',
            onFocus: (e) => e.target.select(),
          })}
          {field('dominio', 'Dominio')}
          {field('rubro', 'Rubro', {}, Object.keys(sectors))}
          {field('distrito', 'Distrito', { maxLength: 60, list: 'distritos' })}
          {field('servicio', 'Servicio estrella', { maxLength: 60 })}
          {field('precio', 'Precio promedio (S/)', {
            type: 'number',
            min: 0.01,
            max: 99999999,
            step: 0.01,
          })}
        </div>
        <datalist id="distritos">
          <option value="Miraflores" />
          <option value="San Isidro" />
        </datalist>
        <h3>Fotos del negocio</h3>
        <p>
          Pega enlaces directos de fotos públicas. Si una tarda o falla, se verá una foto de muestra
          del rubro.
        </p>
        {photos.map((k, i) => (
          <div key={k} className="photo">
            <div className="thumb">
              <Photo c={form} index={i} preview />
            </div>
            {field(k, 'Foto ' + (i + 1) + (i === 2 ? ' (opcional)' : ''), {
              maxLength: 4096,
              type: 'url',
              placeholder: 'https://…',
              required: false,
              pattern: 'https?://.+',
            })}
            {features.enabled && (
              <button
                type="button"
                className="improve"
                disabled={!form[k].startsWith('https://')}
                onClick={() => enhance(k)}
              >
                {pending === k ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
                Mejorar foto con IA
              </button>
            )}
          </div>
        ))}
        {features.enabled && (
          <>
            <p>La mejora envía la foto a fal.ai y consume créditos.</p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
      <div className="form-actions flex justify-end items-center gap-4">
        <button type="button" onClick={close}>
          Cancelar
        </button>
        <button className="save" disabled={!!pending}>
          Guardar cambios
          <Check size={17} />
        </button>
      </div>
    </form>
  );
}

function Share({ c }) {
  const [status, message] = useState('');
  const ref = useRef(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    async function generate() {
      try {
        const response = await fetch('/api/equipo/pitch-enlace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(c),
        });
        const data = await response.json();
        if (response.status === 401)
          return setError('Tu sesión venció. Vuelve a ingresar a Equipo.');
        if (data.error === 'link_too_long')
          return setError('El enlace es demasiado largo. Usa direcciones de fotos más cortas.');
        if (!response.ok || !data.link) throw new Error();
        setResult({ href: new URL(data.link, location.origin).href, days: data.days });
      } catch {
        if (!controller.signal.aborted)
          setError('No se pudo generar el enlace. Revisa tu conexión y vuelve a intentarlo.');
      }
    }
    generate();
    return () => controller.abort();
  }, [c]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(result.href);
      message('Enlace copiado');
    } catch {
      ref.current.select();
      message('Selecciona y copia el enlace');
    }
  }
  if (error) return <p role="alert">{error}</p>;
  if (!result) return <p role="status">Preparando enlace…</p>;
  return (
    <>
      <p>
        Quien tenga el enlace podrá ver la presentación de {c.negocio} durante {result.days} días.
        La configuración queda privada.{c.demo && ' Desde ahí puede abrir su página web.'}
      </p>
      <input
        ref={ref}
        readOnly
        aria-label="Enlace de presentación"
        value={result.href}
        onFocus={(e) => e.target.select()}
      />
      <button className="save mt-5" onClick={copy}>
        {status === 'Enlace copiado' ? <Check size={17} /> : <Link2 size={17} />}
        {status || 'Copiar enlace'}
      </button>
    </>
  );
}
function Dialog({ type, close, save, c }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
    ref.current.querySelector('[name="negocio"]')?.focus({ preventScroll: true });
  }, []);
  return (
    <dialog
      ref={ref}
      className={type}
      aria-labelledby="dialog-title"
      onClose={close}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialoginner">
        <div className="flex justify-between items-center mb-5">
          <h2 id="dialog-title">
            {
              {
                keys: 'Atajos de teclado',
                share: 'Compartir presentación',
                config: 'Configurar cliente',
              }[type]
            }
          </h2>
          <Icon label="Cerrar" onClick={close}>
            <X />
          </Icon>
        </div>
        {type === 'config' ? (
          <Config {...{ close, save, c }} />
        ) : type === 'share' ? (
          <Share c={c} />
        ) : (
          Object.entries({
            'Iniciar, pausar o continuar': 'Espacio',
            'Escena anterior o siguiente': '← →',
            'Pantalla completa': 'F',
            ...(team ? { 'Configurar cliente': 'C' } : {}),
            'Activar o silenciar sonido': 'M',
            'Volver a la portada': 'Esc',
          }).map(([name, key]) => (
            <div className="shortcut" key={key}>
              {name}
              <kbd>{key}</kbd>
            </div>
          ))
        )}
      </div>
    </dialog>
  );
}
function Player({ scenes, t, playing, jump, toggle, scene, home, go }) {
  return (
    <div className="dock">
      <div className="segments flex gap-1.5">
        {starts.slice(0, -1).map((st, i) => (
          <button
            key={st}
            title={scenes[i]}
            aria-label={scenes[i]}
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              jump(
                e.detail && box.width > 0
                  ? st + ((e.clientX - box.left) / box.width) * (starts[i + 1] - st)
                  : st,
              );
            }}
          >
            <i
              style={{
                transform:
                  'scaleX(' + Math.max(0, Math.min(1, (t - st) / (starts[i + 1] - st))) + ')',
              }}
            />
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between controls">
        <div className="sceneName">
          <span>0{scene + 1} / 05</span>
          {scenes[scene]}
        </div>
        <div className="transport flex items-center">
          <Icon label="Escena anterior" onClick={() => (scene ? go(scene - 1) : home())}>
            <SkipBack fill="currentColor" />
          </Icon>
          <Icon label={t >= 42 ? 'Repetir' : playing ? 'Pausar' : 'Reanudar'} onClick={toggle}>
            {t >= 42 ? (
              <RotateCcw />
            ) : playing ? (
              <Pause fill="currentColor" />
            ) : (
              <Play fill="currentColor" />
            )}
          </Icon>
          <Icon label="Siguiente escena" disabled={t >= 42} onClick={() => go(scene + 1)}>
            <SkipForward fill="currentColor" />
          </Icon>
        </div>
        <div className="timer">
          {fmt(t)} <span>/ 00:42</span>
        </div>
      </div>
    </div>
  );
}
function App() {
  const [c, update] = useState(fromUrl);
  const [dialog, modal] = useState(null);
  useClientPhotos(c);
  const [t, setT] = useState(() =>
    new URLSearchParams(location.search).get('escena') === '5' ? 42 : -1,
  );
  const [playing, play] = useState(false);
  const [audio, audible] = useState(false);
  const [full, setFull] = useState(false);
  const cover = t < 0;
  const scene = starts.findLastIndex((start) => t >= start);
  const jump = (time) => {
    setT(Math.min(42, Math.max(0, time)));
    if (time >= 42) play(false);
  };
  function configure() {
    if (!team) return;
    play(false);
    modal('config');
  }
  function go(i) {
    // Never strand a paused presenter on a blank first frame.
    jump(playing ? starts[i] : [6.9, 9.9, 30.7, 40.7, 42][i]);
  }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => setFull(false));
    else if (full) setFull(false);
    else if (document.documentElement.requestFullscreen)
      document.documentElement.requestFullscreen().catch(() => setFull(true));
    else setFull(true);
  }
  function start(time = 0, expand = false) {
    if (expand && !full) fullscreen();
    setT(time);
    play(time < 42);
  }
  function home() {
    play(false);
    setT(-1);
    if (full) fullscreen();
  }
  const toggle = () => (cover ? start(0, true) : t >= 42 ? start() : play(!playing));
  function save(data) {
    if (!team) return;
    update(data);
    history.replaceState(null, '', linkFor(data) + (scene === 4 ? '&escena=5' : ''));
    modal(null);
  }
  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement);
    const onHide = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener('fullscreenchange', onFull);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('fullscreenchange', onFull);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);
  useEffect(() => {
    if (audio) chime();
  }, [scene]);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(),
      frame;
    const tick = (now) => {
      // Cap React updates on high-refresh tablets without slowing the clock.
      if (now - last < 1000 / 65) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const elapsed = (now - last) / 1000;
      last = now;
      setT((v) => Math.min(42, v + Math.max(0, elapsed)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  useEffect(() => {
    if (t === 42) play(false);
  }, [t === 42]);
  function mute() {
    sound(!audio);
    audible(!audio);
  }
  useEffect(() => {
    const key = (e) => {
      if (dialog || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.code === 'KeyC') configure();
      if (e.code === 'Space' && !e.target.closest?.(cover ? 'a,button' : 'a')) {
        e.preventDefault();
        toggle();
      }
      if (e.code === 'Escape' && !cover) home();
      if (e.code === 'ArrowRight' && scene < 4) cover ? start() : go(scene + 1);
      if (e.code === 'ArrowLeft' && !cover) scene === 0 ? home() : go(scene - 1);
      if (e.code === 'KeyF') fullscreen();
      if (e.code === 'KeyM') mute();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [dialog, scene, playing, full, audio]);
  return (
    <div className={'app ' + (cover ? 'home' : 'cinema') + (full ? ' full' : '')}>
      <header className="bar flex items-center justify-between">
        <Brand />
        <div className="tools flex items-center">
          {cover ? (
            team && (
              <>
                <a
                  className="shareLink"
                  href="/equipo/pitch/demos"
                  aria-label="Demos"
                  title="Demos"
                >
                  <FolderOpen />
                  Demos
                </a>
                <button className="shareLink" aria-label="Compartir" onClick={() => modal('share')}>
                  <Share2 />
                  Compartir
                </button>
              </>
            )
          ) : (
            <>
              {scene !== 4 && <span className="simulation">Simulación</span>}
              {scene !== 4 && <SiteLink c={c} className="shareLink" />}
              {team && (
                <Icon label="Configurar cliente" onClick={configure}>
                  <SlidersHorizontal />
                </Icon>
              )}
            </>
          )}
          <Icon label={audio ? 'Silenciar' : 'Activar sonido'} onClick={mute}>
            {audio ? <Volume2 /> : <VolumeX />}
          </Icon>
          <Icon
            label={full ? 'Salir de pantalla completa' : 'Pantalla completa'}
            onClick={fullscreen}
          >
            {full ? <Minimize /> : <Maximize />}
          </Icon>
          {!cover && (
            <Icon label="Volver a la portada" onClick={home}>
              <X />
            </Icon>
          )}
        </div>
      </header>
      {cover ? (
        <Cover key="cover" {...{ c, start, modal }} />
      ) : (
        <motion.div
          className="film"
          key="film"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
        >
          <Stage pause={() => play(false)} {...{ c, t, scene }} />
          <Player scenes={labelsFor(c)} {...{ t, playing, jump, toggle, scene, home, go }} />
        </motion.div>
      )}
      {dialog && (team || dialog === 'keys') && (
        <Dialog type={dialog} close={() => modal(null)} {...{ c, save }} />
      )}
    </div>
  );
}
createRoot(document.querySelector('#root')).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
