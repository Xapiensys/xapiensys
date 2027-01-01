/*
 * Captura desde Google Maps SIN terminal (marcador «Capturar a Xapiensys»).
 * Corre en la pestaña de Maps del propio vendedor, a ritmo humano: recorre la lista de
 * resultados, abre cada ficha, lee los datos públicos y al final abre /equipo/admin con todo
 * listo para importar (vía /equipo/recibir). /equipo/admin lo convierte en enlace `javascript:` (cambia __ORIGIN__).
 * Mismos selectores que scripts/maps/capturar.mjs. Corre fuera del sitio: no hay tokens de
 * color disponibles en la página de Google, por eso los colores van escritos aquí.
 */
(async () => {
  const ORIGIN = '__ORIGIN__';
  const MAX = 40;
  if (window.__xpCapture) return;
  if (!/google\.[a-z.]+\/maps/.test(location.href)) {
    alert(
      'Primero busca en Google Maps (por ejemplo «ferreterías en Villa El Salvador») y luego toca este botón.',
    );
    return;
  }
  window.__xpCapture = true;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pause = () => sleep(1500 + Math.random() * 1500);
  const clean = (s) => (s || '').replace(/[-]/g, '').replace(/\s+/g, ' ').trim();
  const el = (tag, text, style) => {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (style) Object.assign(n.style, style);
    return n;
  };

  // Panel de progreso (sin innerHTML: Maps exige Trusted Types).
  const box = el('div', '', {
    position: 'fixed',
    zIndex: '2147483647',
    right: '16px',
    bottom: '16px',
    width: '300px',
    padding: '16px 18px',
    borderRadius: '14px',
    background: '#0b0d10',
    color: '#f4f5f7',
    font: '14px/1.45 system-ui, sans-serif',
    border: '1px solid rgba(0, 221, 235, 0.4)',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
  });
  const head = el('p', 'Xapiensys · captura', {
    margin: '0 0 6px',
    color: '#00ddeb',
    fontWeight: '600',
    letterSpacing: '0.04em',
  });
  const msg = el('p', 'Preparando…', { margin: '0 0 10px' });
  const track = el('div', '', {
    height: '4px',
    borderRadius: '4px',
    background: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
    margin: '0 0 12px',
  });
  const fill = el('div', '', {
    height: '100%',
    width: '0%',
    background: '#00ddeb',
    transition: 'width .4s',
  });
  track.append(fill);
  const btn = el('button', 'Detener', {
    font: 'inherit',
    fontWeight: '600',
    padding: '9px 16px',
    borderRadius: '999px',
    border: '1px solid rgba(255, 255, 255, 0.25)',
    background: 'transparent',
    color: '#f4f5f7',
    cursor: 'pointer',
  });
  box.append(head, msg, track, btn);
  document.body.append(box);

  let stopped = false;
  const items = [];
  const query = clean(document.querySelector('#searchboxinput, input[name="q"]')?.value);
  btn.onclick = () => {
    stopped = true;
  };

  /** Maps no dibuja la ficha en una pestaña oculta: se espera a que vuelva en vez de leer a medias. */
  const awake = async () => {
    if (!document.hidden) return;
    const before = msg.textContent;
    msg.textContent = 'En pausa: vuelve a esta pestaña para seguir leyendo.';
    while (document.hidden && !stopped) await sleep(400);
    msg.textContent = before;
    await sleep(600);
  };

  const finish = (note) => {
    window.__xpCapture = false;
    fill.style.width = '100%';
    if (!items.length) {
      msg.textContent = note || 'No pude leer ningún negocio. Prueba otra búsqueda.';
      btn.textContent = 'Cerrar';
      btn.onclick = () => box.remove();
      return;
    }
    msg.textContent = `${note ? note + ' ' : ''}Listo: ${items.length} negocios leídos.`;
    btn.textContent = `Enviar a Xapiensys (${items.length})`;
    Object.assign(btn.style, { background: '#00ddeb', color: '#050608', borderColor: '#00ddeb' });
    btn.onclick = () => {
      const url = `${ORIGIN}/equipo/recibir#captura=${encodeURIComponent(
        JSON.stringify({ query, capturedAt: new Date().toISOString(), items }),
      )}`;
      if (!window.open(url, '_blank')) location.href = url;
      box.remove();
    };
  };

  const coords = (href) => {
    const at =
      href.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || href.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    return at ? { lat: Number(at[1]), lng: Number(at[2]) } : { lat: '', lng: '' };
  };

  /** Reseñas: la etiqueta de las estrellas también es un aria-label, por eso se busca la palabra. */
  const reviewCount = (root) => {
    for (const n of root.querySelectorAll('[aria-label]')) {
      const m = (n.getAttribute('aria-label') || '').match(/([\d.,\s]+)\s*(reseñ|opinion|review)/i);
      if (m) return Number(m[1].replace(/\D/g, '')) || '';
    }
    return '';
  };

  /** Fotos del local (no las de cada reseña ni los avatares), sin el sufijo de tamaño. */
  const photosIn = (root, sel) =>
    [...root.querySelectorAll(sel)]
      .map((i) => i.currentSrc || i.src || '')
      .filter((u) => /^https:\/\/lh\d\.(googleusercontent|ggpht)\.com\//.test(u))
      .filter((u) => !/\/a-?\//.test(u))
      .map((u) => u.split('=')[0]);
  const uniq = (list) => [...new Set(list)].slice(0, 6);

  /** «viernes(Navidad)9–5 El horario podría cambiar» → «viernes 9–5». */
  const hourRow = (row) =>
    clean(
      [...row.querySelectorAll('td')]
        .map((td) => td.textContent)
        .join(' ')
        .replace(/\([^)]*\)/g, ' ')
        .replace(
          /El horario podr[ií]a cambiar|Los horarios pueden variar|Hours might differ/gi,
          ' ',
        ),
    );

  /** Lee la ficha abierta (panel role=main con el nombre del negocio). */
  const readPane = (pane, href) => {
    const q = (sel) => pane.querySelector(sel);
    const ratingTxt = clean(q('div.F7nice span[aria-hidden="true"]')?.textContent);
    const rating = Number(ratingTxt.replace(',', '.'));
    const head = q('div.F7nice');
    const site = q('a[data-item-id="authority"]')?.getAttribute('href') || '';
    const hours = [...pane.querySelectorAll('table tr')]
      .map(hourRow)
      .filter(Boolean)
      .slice(0, 7)
      .join(' | ');
    return {
      name: clean(q('h1')?.textContent),
      category: clean(q('button[jsaction*="category"]')?.textContent),
      address: clean(q('button[data-item-id="address"]')?.textContent),
      phone: (q('[data-item-id^="phone:tel:"]')?.getAttribute('data-item-id') || '').replace(
        'phone:tel:',
        '',
      ),
      website: site && !site.includes('google.') ? site : '',
      rating: rating > 0 ? rating : '',
      reviews: head ? reviewCount(head) : '',
      mapsUrl: href,
      hours,
      photos: uniq(photosIn(pane, 'button[jsaction*="heroHeaderImage"] img')),
      ...coords(href),
    };
  };

  /** Tarjeta de la lista: trae hasta 4 fotos, rubro, zona y reseñas sin abrir la ficha. */
  const readCard = (a) => {
    const card = a.parentElement || a;
    const stars =
      [...card.querySelectorAll('[role="img"][aria-label]')]
        .map((n) => n.getAttribute('aria-label') || '')
        .find((t) => /estrella|star/i.test(t)) || '';
    const m = stars.match(/(\d+[.,]\d)\D+([\d.,]+)/);
    const lines = (card.innerText || '').split('\n').map(clean).filter(Boolean);
    const at = lines.findIndex((l) => /^\d[.,]\d/.test(l));
    const info = (lines[at + 1] || '').split('·').map(clean).filter(Boolean);
    return {
      name: clean(a.getAttribute('aria-label')),
      category: at >= 0 ? info[0] || '' : '',
      address: at >= 0 && info.length > 1 ? info[info.length - 1] : '',
      phone: '',
      website: '',
      rating: m ? Number(m[1].replace(',', '.')) : '',
      reviews: m ? Number(m[2].replace(/\D/g, '')) : '',
      mapsUrl: a.href,
      hours: '',
      photos: uniq(photosIn(card, 'img')),
      ...coords(a.href),
    };
  };

  /** La ficha manda; lo que le falte lo completa la tarjeta. */
  const merge = (card, pane) => {
    const out = { ...card };
    for (const k of Object.keys(pane)) if (pane[k] !== '' && k !== 'photos') out[k] = pane[k];
    out.photos = uniq([...pane.photos, ...card.photos]);
    return out;
  };

  const placeId = (href) => (href.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i) || [])[1] || '';
  const linkTo = (href) => {
    const id = placeId(href);
    return [...document.querySelectorAll('a[href*="/maps/place/"]')].find((a) =>
      id ? a.href.includes(id) : a.href === href,
    );
  };
  /** En ventanas angostas Maps quita la lista al abrir una ficha: hay que volver a ella. */
  const backToList = async (href) => {
    for (let t = 0; t < 30; t++) {
      const link = linkTo(href);
      if (link) return link;
      const list = document.querySelector('div[role="feed"]');
      if (list) list.scrollBy(0, list.clientHeight * (t % 10 === 9 ? -9 : 0.8));
      else if (t % 8 === 0) history.back();
      await sleep(450);
    }
    return null;
  };

  const paneFor = async (name) => {
    for (let t = 0; t < 40; t++) {
      await awake();
      const pane = [...document.querySelectorAll('div[role="main"][aria-label]')].find(
        (p) => clean(p.getAttribute('aria-label')) === name && p.querySelector('h1'),
      );
      if (pane) return pane;
      await sleep(200);
    }
    return null;
  };

  try {
    const feed = document.querySelector('div[role="feed"]');
    if (!feed) {
      const pane = document.querySelector('div[role="main"][aria-label]');
      if (/\/maps\/place\//.test(location.href) && pane) items.push(readPane(pane, location.href));
      return finish(items.length ? '' : 'No veo una lista de resultados en esta pestaña.');
    }

    // 1. Baja por la lista hasta juntar suficientes negocios.
    msg.textContent = 'Recorriendo la lista de resultados…';
    const seen = new Map();
    for (let i = 0; i < 25 && seen.size < MAX && !stopped; i++) {
      await awake();
      feed.querySelectorAll('a[href*="/maps/place/"]').forEach((a) => {
        const key = placeId(a.href) || a.href.split('?')[0];
        if (!a.getAttribute('aria-label')) return;
        // Las fotos cargan un poco después: se queda con la lectura que trajo más.
        const card = readCard(a);
        const old = seen.get(key);
        if (!old || card.photos.length > old.photos.length) seen.set(key, card);
      });
      if (/Llegaste al final|reached the end/i.test(feed.textContent || '')) break;
      feed.scrollBy(0, feed.clientHeight * 0.9);
      await sleep(1200 + Math.random() * 1200);
    }
    const targets = [...seen.values()].slice(0, MAX);

    // 2. Abre cada ficha con pausas y completa teléfono, web, horario y dirección exacta.
    let partial = 0;
    for (const [i, card] of targets.entries()) {
      await awake();
      if (stopped) {
        // Lo ya visto en la lista no se pierde.
        items.push(...targets.slice(i));
        break;
      }
      const { name } = card;
      msg.textContent = `Leyendo ${i + 1} de ${targets.length}: ${name}`;
      fill.style.width = `${Math.round((i / targets.length) * 100)}%`;
      const live = await backToList(card.mapsUrl);
      let pane = null;
      if (live) {
        live.scrollIntoView({ block: 'center' });
        live.click();
        pane = await paneFor(name);
        if (pane) await sleep(500); // la foto de cabecera entra al final
      }
      if (!pane) partial += 1;
      items.push(pane ? merge(card, readPane(pane, card.mapsUrl)) : card);
      await pause();
    }
    finish(stopped ? 'Detenido.' : partial ? `${partial} sin teléfono: su ficha no abrió.` : '');
  } catch (error) {
    finish(`Se cortó la lectura (${error && error.message ? error.message : 'error'}).`);
  }
})();
