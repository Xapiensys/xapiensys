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
  const query = clean(document.querySelector('#searchboxinput')?.value);
  btn.onclick = () => {
    stopped = true;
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

  /** Lee la ficha abierta (panel role=main con el nombre del negocio). */
  const readPane = (pane, href) => {
    const q = (sel) => pane.querySelector(sel);
    const ratingTxt = clean(q('div.F7nice span[aria-hidden="true"]')?.textContent);
    const reviewsTxt = clean(q('div.F7nice span[aria-label]')?.textContent);
    const rating = Number(ratingTxt.replace(',', '.'));
    const reviews = Number(reviewsTxt.replace(/\D/g, ''));
    const site = q('a[data-item-id="authority"]')?.getAttribute('href') || '';
    const hours = [...pane.querySelectorAll('table tr')]
      .map((r) => clean([...r.querySelectorAll('td')].map((td) => td.textContent).join(' ')))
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
      reviews: reviews > 0 ? reviews : '',
      mapsUrl: href,
      hours,
      ...coords(href),
    };
  };

  /** Respaldo si la ficha no abre: lo que muestra la tarjeta de la lista. */
  const readCard = (a) => {
    const card = a.parentElement || a;
    const stars = card.querySelector('[role="img"][aria-label]')?.getAttribute('aria-label') || '';
    const m = stars.match(/(\d+[.,]\d)\D+([\d.,]+)/);
    return {
      name: clean(a.getAttribute('aria-label')),
      category: '',
      address: '',
      phone: '',
      website: '',
      rating: m ? Number(m[1].replace(',', '.')) : '',
      reviews: m ? Number(m[2].replace(/\D/g, '')) : '',
      mapsUrl: a.href,
      hours: '',
      ...coords(a.href),
    };
  };

  const paneFor = async (name) => {
    for (let t = 0; t < 40; t++) {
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
      feed.querySelectorAll('a[href*="/maps/place/"]').forEach((a) => {
        const key = a.href.split('?')[0];
        if (!seen.has(key) && a.getAttribute('aria-label')) seen.set(key, a);
      });
      if (/Llegaste al final|reached the end/i.test(feed.textContent || '')) break;
      feed.scrollBy(0, feed.clientHeight * 0.9);
      await sleep(1200 + Math.random() * 1200);
    }
    const targets = [...seen.values()].slice(0, MAX);

    // 2. Abre cada ficha con pausas y lee sus datos.
    for (const [i, a] of targets.entries()) {
      if (stopped) break;
      const name = clean(a.getAttribute('aria-label'));
      msg.textContent = `Leyendo ${i + 1} de ${targets.length}: ${name}`;
      fill.style.width = `${Math.round((i / targets.length) * 100)}%`;
      const live = document.querySelector(`a[href="${CSS.escape(a.getAttribute('href'))}"]`) || a;
      live.scrollIntoView({ block: 'center' });
      live.click();
      const pane = await paneFor(name);
      const item = pane ? readPane(pane, live.href) : readCard(live);
      if (item.name) items.push(item);
      await pause();
    }
    finish(stopped ? 'Detenido.' : '');
  } catch (error) {
    finish(`Se cortó la lectura (${error && error.message ? error.message : 'error'}).`);
  }
})();
