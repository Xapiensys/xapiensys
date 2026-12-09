/**
 * Interacción de /admin/agenda: pestañas de canal, tira de la semana, tarjetas por día,
 * hoja de lectura, elegir / quitar / descartar / mover / hecho (guardado con POST
 * /api/admin/agenda) y "Copiar plan para Claude". Se arma con DOM y clases: la CSP no deja
 * usar style="" en línea.
 */

type Linea = { quien: string; texto: string };
type Idea = {
  id: string;
  canal: string;
  dia: string;
  diaOriginal: string;
  estado: 'candidato' | 'elegido' | 'descartado';
  estadoOriginal: string;
  hecho: boolean;
  orden: number;
  titulo: string;
  pilar: string;
  formato: string;
  objetivo: string;
  puerta: number;
  seg: number;
  palabras: number;
  gancho: string;
  texto: string;
  guion: Linea[];
  remate: string;
  cta: string;
  envio: string;
  fuente: string;
  verificar: string;
  ficha: string;
  fichaId: string;
};
type Data = {
  hoy: string;
  file: string;
  inicio: string;
  dias: string[];
  meta: { min: number; max: number };
  db: boolean;
  ideas: Idea[];
};

const CANAL_KEY = 'xp_agenda_canal';
const FORMATOS: Record<string, string> = {
  A: 'Sketch',
  B: 'Narración',
  C: 'Arena',
  D: 'Niveles',
  E: 'Prueba real',
};
const OBJETIVO: Record<string, string> = {
  alcance: 'Alcance',
  confianza: 'Confianza',
  conversion: 'Conversión',
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T | null;
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
/** Resalta [PENDIENTE…] para que salte a la vista lo que falta llenar. */
const rich = (s: string) =>
  esc(s.replace(/`/g, '')).replace(/\[[^\]]+\]/g, (m) => `<mark class="ag-pend">${m}</mark>`);
const fecha = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-PE', { timeZone: 'UTC', ...o });
/** "CLIENTE: ¿Web? DUEÑO: Facebook." → "¿Web? — Facebook." para la vista corta de la tarjeta. */
const sinHablantes = (s: string) =>
  s
    .replace(/^[A-ZÁÉÍÓÚÑ ]{3,20}:\s*/, '')
    .replace(/\s+[A-ZÁÉÍÓÚÑ]{3,}(?: [A-ZÁÉÍÓÚÑ]{3,})?:\s*/g, ' — ')
    .replace(/^"(.*)"$/, '$1');
const seg = (i: Idea) => i.seg || Math.round(i.palabras / 2.5);
const pendiente = (i: Idea) =>
  Boolean(i.verificar) ||
  [i.gancho, i.remate, ...i.guion.map((l) => l.texto)].some((t) =>
    /\[PENDIENTE|\[RESULTADO/.test(t),
  );
const listo = (i: Idea) => i.puerta >= 15 && !pendiente(i);
const spkClass = (q: string) => {
  let h = 0;
  for (const c of q) h = (h * 31 + c.charCodeAt(0)) % 997;
  return q === 'NARRADOR' ? 'spk-n' : q === 'ROBOT' ? 'spk-r' : `spk-${h % 4}`;
};

export function bootAgenda(): void {
  const raw = $('ag-data');
  const root = $('ag');
  if (!raw || !root) return;
  const data = JSON.parse(raw.textContent || 'null') as Data | null;
  if (!data) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let canal = localStorage.getItem(CANAL_KEY) === 'jefferson' ? 'jefferson' : 'xapiensys';
  let dia = data.dias.includes(data.hoy)
    ? data.hoy
    : data.hoy < data.dias[0]!
      ? data.dias[0]!
      : data.dias[data.dias.length - 1]!;
  let abierta: string | null = null;

  const delCanal = () => data.ideas.filter((i) => i.canal === canal);
  const delDia = (d: string, c = canal) =>
    data.ideas.filter((i) => i.canal === c && i.dia === d).sort((a, b) => a.orden - b.orden);
  const cuenta = (d: string, c = canal) => {
    const l = delDia(d, c);
    return {
      elegidos: l.filter((i) => i.estado === 'elegido').length,
      hechos: l.filter((i) => i.estado === 'elegido' && i.hecho).length,
      candidatos: l.filter((i) => i.estado === 'candidato').length,
    };
  };

  // ---------- toast y confeti ----------
  let toastTimer = 0;
  const toast = (msg: string, tipo: 'ok' | 'error' = 'ok') => {
    const t = $('ag-toast');
    if (!t) return;
    t.textContent = msg;
    t.className = `ag-toast show ${tipo}`;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (t.className = 'ag-toast'), 2600);
  };
  const confeti = () => {
    const box = $('ag-confetti');
    if (!box || reduced) return;
    box.replaceChildren();
    for (let k = 0; k < 42; k++) {
      const p = document.createElement('i');
      p.className = `c${k % 4}`;
      p.style.setProperty('--x', `${Math.round(Math.random() * 100)}vw`);
      p.style.setProperty('--d', `${(Math.random() * 0.6).toFixed(2)}s`);
      p.style.setProperty('--r', `${Math.round(Math.random() * 720 - 360)}deg`);
      box.append(p);
    }
    window.setTimeout(() => box.replaceChildren(), 2600);
  };

  // ---------- KPIs ----------
  const racha = () => {
    let n = 0;
    for (let k = data.dias.indexOf(data.hoy); k >= 0; k--) {
      const d = data.dias[k]!;
      const c = cuenta(d);
      if (c.hechos >= data.meta.min) n++;
      else if (d !== data.hoy) break;
    }
    return n;
  };
  const ring = (val: number, max: number) => {
    const r = 26;
    const len = 2 * Math.PI * r;
    const p = Math.max(0, Math.min(1, max ? val / max : 0));
    return `<svg class="ag-ring" viewBox="0 0 64 64" aria-hidden="true">
      <circle class="bg" cx="32" cy="32" r="${r}" />
      <circle class="fg" cx="32" cy="32" r="${r}" stroke-dasharray="${(p * len).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 32 32)" />
    </svg>`;
  };
  const renderKpis = () => {
    const el = $('ag-kpis');
    if (!el) return;
    const hoyEnSemana = data.dias.includes(data.hoy);
    const c = cuenta(hoyEnSemana ? data.hoy : dia);
    const ideas = delCanal();
    const elegidos = ideas.filter((i) => i.estado === 'elegido');
    const hechos = elegidos.filter((i) => i.hecho).length;
    const meta = data.meta.min * data.dias.length;
    const listos = elegidos.filter((i) => !i.hecho && listo(i)).length;
    const bloqueados = elegidos.filter((i) => !i.hecho && !listo(i)).length;
    el.innerHTML = `
      <div class="ag-kpi big">
        ${ring(c.hechos, data.meta.min)}
        <div>
          <span class="ag-k">${hoyEnSemana ? 'HOY' : 'DÍA'}</span>
          <strong>${c.hechos}<small>/${data.meta.min}</small></strong>
          <span class="ag-sub">hechos · ${c.elegidos} elegidos</span>
        </div>
      </div>
      <div class="ag-kpi">
        <span class="ag-k">SEMANA</span>
        <strong>${hechos}<small>/${meta}</small></strong>
        <span class="ag-bar"><svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="bg" width="100" height="6" rx="3"/><rect class="fg" width="${Math.min(100, (hechos / meta) * 100).toFixed(1)}" height="6" rx="3"/></svg></span>
        <span class="ag-sub">${elegidos.length} elegidos en total</span>
      </div>
      <div class="ag-kpi">
        <span class="ag-k">RACHA</span>
        <strong>${racha()}<small> día${racha() === 1 ? '' : 's'}</small></strong>
        <span class="ag-sub">con la meta cumplida</span>
      </div>
      <div class="ag-kpi">
        <span class="ag-k">PARA PRODUCIR</span>
        <strong>${listos}<small> listos</small></strong>
        <span class="ag-sub">${bloqueados} esperan datos o prueba real</span>
      </div>`;
  };

  // ---------- tira de la semana ----------
  const renderStrip = () => {
    const el = $('ag-strip');
    if (!el) return;
    el.innerHTML = data.dias
      .map((d) => {
        const c = cuenta(d);
        const segs = Array.from({ length: data.meta.max }, (_, k) => {
          const cls =
            k < c.hechos ? 'done' : k < c.elegidos ? 'on' : k < data.meta.min ? 'need' : '';
          return `<i class="${cls}"></i>`;
        }).join('');
        const estado = [
          d === data.hoy ? 'hoy' : '',
          d < data.hoy ? 'pasado' : '',
          c.hechos >= data.meta.min ? 'cumplido' : '',
        ].join(' ');
        return `<button type="button" role="tab" class="ag-dayb ${estado}" data-dia="${d}" aria-selected="${d === dia}" tabindex="${d === dia ? 0 : -1}">
          <span class="ag-dow">${esc(fecha(d, { weekday: 'short' }).replace('.', ''))}</span>
          <span class="ag-num">${fecha(d, { day: 'numeric' })}</span>
          ${d === data.hoy ? '<span class="ag-hoy">HOY</span>' : ''}
          <span class="ag-segs" aria-hidden="true">${segs}</span>
          <span class="ag-sr">${c.elegidos} elegidos, ${c.hechos} hechos</span>
        </button>`;
      })
      .join('');
  };

  // ---------- tarjetas ----------
  const chips = (i: Idea) => `
    <span class="ag-chip pilar">${esc(i.pilar)}</span>
    <span class="ag-chip">${esc(FORMATOS[i.formato] ?? i.formato)}</span>
    <span class="ag-chip obj-${esc(i.objetivo)}">${esc(OBJETIVO[i.objetivo] ?? i.objetivo)}</span>`;
  const moverSelect = (i: Idea) => `
    <label class="ag-move">
      <span class="ag-sr">Mover a otro día</span>
      <select data-act="mover" data-id="${esc(i.id)}">
        ${data.dias
          .map(
            (d) =>
              `<option value="${d}" ${d === i.dia ? 'selected' : ''}>${d === i.dia ? 'Mover…' : esc(fecha(d, { weekday: 'short', day: 'numeric' }))}</option>`,
          )
          .join('')}
      </select>
    </label>`;
  const card = (i: Idea, n: number) => {
    const p = i.puerta;
    const acciones =
      i.estado === 'elegido'
        ? `<button type="button" class="ag-btn check ${i.hecho ? 'on' : ''}" data-act="hecho" data-id="${esc(i.id)}" aria-pressed="${i.hecho}">${i.hecho ? '✓ Hecho' : 'Marcar hecho'}</button>
           <button type="button" class="ag-btn ghost" data-act="quitar" data-id="${esc(i.id)}">Quitar</button>`
        : i.estado === 'candidato'
          ? `<button type="button" class="ag-btn pick" data-act="elegir" data-id="${esc(i.id)}">＋ Elegir</button>
             <button type="button" class="ag-btn ghost" data-act="descartar" data-id="${esc(i.id)}">Descartar</button>`
          : `<button type="button" class="ag-btn ghost" data-act="recuperar" data-id="${esc(i.id)}">Recuperar</button>`;
    return `<article class="ag-card ${i.estado} ${i.hecho ? 'hecho' : ''}" data-id="${esc(i.id)}">
      <div class="ag-card-top">
        ${i.estado === 'elegido' ? `<span class="ag-slot">${n}</span>` : ''}
        <div class="ag-chips">${chips(i)}</div>
        <span class="ag-score ${p >= 15 ? 'ok' : 'low'}" title="Puerta estimada">${p}<small>/20</small></span>
      </div>
      <button type="button" class="ag-card-main" data-act="leer" data-id="${esc(i.id)}">
        <h3>${rich(i.titulo)}</h3>
        <p class="ag-hook">${rich(sinHablantes(i.gancho))}</p>
        <span class="ag-meta">
          <span>~${seg(i)} s</span>
          ${i.ficha ? '<span class="ag-tag ficha">Ficha completa</span>' : ''}
          ${pendiente(i) ? '<span class="ag-tag warn">Falta verificar</span>' : '<span class="ag-tag ok">Listo para ficha</span>'}
          ${i.dia !== i.diaOriginal ? '<span class="ag-tag">Movido</span>' : ''}
        </span>
      </button>
      <div class="ag-actions">
        <button type="button" class="ag-btn ghost" data-act="leer" data-id="${esc(i.id)}">Leer</button>
        ${acciones}
        ${i.estado !== 'descartado' ? moverSelect(i) : ''}
      </div>
    </article>`;
  };

  const renderDay = () => {
    const el = $('ag-day');
    if (!el) return;
    const l = delDia(dia);
    const el2 = l.filter((i) => i.estado === 'elegido');
    const ca = l.filter((i) => i.estado === 'candidato');
    const de = l.filter((i) => i.estado === 'descartado');
    const c = cuenta(dia);
    const falta = Math.max(0, data.meta.min - c.elegidos);
    const titulo = fecha(dia, { weekday: 'long', day: 'numeric', month: 'long' });
    el.innerHTML = `
      <header class="ag-day-head">
        <h2>${esc(titulo.charAt(0).toUpperCase() + titulo.slice(1))}${dia === data.hoy ? ' <span class="ag-hoy">HOY</span>' : ''}</h2>
        <p>${c.elegidos} elegidos · ${c.hechos} hechos · meta ${data.meta.min}–${data.meta.max}${falta ? ` · <b>faltan ${falta}</b>` : c.elegidos > data.meta.max ? ' · <b>pasaste el máximo</b>' : ''}</p>
      </header>
      <div class="ag-cols">
        <section class="ag-col">
          <h3 class="ag-col-h"><span>Elegidos</span><span class="ag-count">${el2.length}</span></h3>
          ${el2.map((i, k) => card(i, k + 1)).join('') || '<p class="ag-empty-col">Nada elegido todavía. Elige de los candidatos →</p>'}
          ${falta ? Array.from({ length: falta }, () => '<div class="ag-ghost">Espacio libre</div>').join('') : ''}
        </section>
        <section class="ag-col cand">
          <h3 class="ag-col-h"><span>Candidatos</span><span class="ag-count">${ca.length}</span></h3>
          ${ca.map((i) => card(i, 0)).join('') || '<p class="ag-empty-col">Sin candidatos para este día.</p>'}
          ${
            de.length
              ? `<details class="ag-desc"><summary>Descartados (${de.length})</summary>${de.map((i) => card(i, 0)).join('')}</details>`
              : ''
          }
        </section>
      </div>`;
  };

  // ---------- hoja de lectura ----------
  const guionPlano = (i: Idea) =>
    [
      `# ${i.titulo}`,
      ...i.guion.map((l) => `${l.quien}: ${l.texto}`),
      i.remate ? `Remate: ${i.remate}` : '',
      i.cta ? `CTA: ${i.cta}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  const renderSheet = () => {
    const box = $('ag-sheet-body');
    const i = data.ideas.find((x) => x.id === abierta);
    if (!box || !i) return;
    const bloque = (t: string, v: string, cls = '') =>
      v ? `<section class="ag-blk ${cls}"><h4>${t}</h4><p>${rich(v)}</p></section>` : '';
    const accion =
      i.estado === 'elegido'
        ? `<button type="button" class="ag-btn check ${i.hecho ? 'on' : ''}" data-act="hecho" data-id="${esc(i.id)}" aria-pressed="${i.hecho}">${i.hecho ? '✓ Hecho' : 'Marcar hecho'}</button>
           <button type="button" class="ag-btn ghost" data-act="quitar" data-id="${esc(i.id)}">Quitar de elegidos</button>`
        : i.estado === 'candidato'
          ? `<button type="button" class="ag-btn pick" data-act="elegir" data-id="${esc(i.id)}">＋ Elegir para ${esc(fecha(i.dia, { weekday: 'long' }))}</button>`
          : `<button type="button" class="ag-btn ghost" data-act="recuperar" data-id="${esc(i.id)}">Recuperar</button>`;
    box.innerHTML = `
      <header class="ag-sheet-head ${i.canal === 'jefferson' ? 'j' : 'x'}">
        <div class="ag-chips">${chips(i)}<span class="ag-chip">${esc(i.id)}</span></div>
        <button type="button" class="ag-x" data-act="cerrar" aria-label="Cerrar">✕</button>
        <h2 id="ag-sheet-title">${rich(i.titulo)}</h2>
        <p class="ag-sheet-sub">${esc(fecha(i.dia, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${i.estado}${i.hecho ? ' · hecho' : ''}</p>
        <div class="ag-stats">
          <span><b class="${i.puerta >= 15 ? 'ok' : 'low'}">${i.puerta}</b>/20 puerta</span>
          <span><b>${i.palabras}</b> palabras</span>
          <span><b>~${seg(i)}</b> s</span>
        </div>
      </header>
      ${i.gancho ? `<section class="ag-blk hook"><h4>Gancho · 0–2 s</h4><p>${rich(i.gancho)}</p>${i.texto ? `<p class="ag-onscreen">En pantalla: <b>${rich(i.texto)}</b></p>` : ''}</section>` : ''}
      ${
        i.guion.length
          ? `<section class="ag-blk"><h4>Guion</h4><ol class="ag-lines">${i.guion
              .map(
                (l) =>
                  `<li><span class="ag-spk ${spkClass(l.quien)}">${esc(l.quien)}</span><span>${rich(l.texto)}</span></li>`,
              )
              .join('')}</ol></section>`
          : ''
      }
      ${bloque('Remate', i.remate, 'remate')}
      ${bloque('CTA', i.cta)}
      ${bloque('¿A quién se lo mandarían?', i.envio)}
      ${bloque('Fuente', i.fuente)}
      ${bloque('Antes de producir', i.verificar, 'warn')}
      <footer class="ag-sheet-foot">
        ${accion}
        <button type="button" class="ag-btn ghost" data-act="copiar" data-id="${esc(i.id)}">Copiar guion</button>
        ${i.fichaId ? `<a class="ag-btn ghost" href="/admin/guiones?id=${encodeURIComponent(i.fichaId)}">Abrir ficha completa →</a>` : ''}
      </footer>`;
  };
  const sheet = $<HTMLDialogElement>('ag-sheet');
  const abrir = (id: string) => {
    abierta = id;
    renderSheet();
    if (sheet && !sheet.open) sheet.showModal();
  };
  sheet?.addEventListener('close', () => (abierta = null));
  sheet?.addEventListener('click', (e) => {
    if (e.target === sheet) sheet.close();
  });

  // ---------- render general ----------
  const renderAll = () => {
    root.dataset['canal'] = canal;
    document.querySelectorAll<HTMLButtonElement>('.ag-tab').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset['canal'] === canal));
    });
    renderKpis();
    renderStrip();
    renderDay();
    if (abierta) renderSheet();
  };

  // ---------- guardar ----------
  const guardar = async (
    i: Idea,
    cambio: Partial<Pick<Idea, 'estado' | 'dia' | 'hecho'>>,
  ): Promise<boolean> => {
    const antes = { estado: i.estado, dia: i.dia, hecho: i.hecho };
    const hechosAntes = cuenta(data.hoy, i.canal).hechos;
    Object.assign(i, cambio);
    if (i.estado !== 'elegido') i.hecho = false;
    renderAll();
    if (!data.db) {
      toast('Sin base de datos: el cambio no se guarda', 'error');
      return false;
    }
    try {
      const res = await fetch('/api/admin/agenda', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ideaId: i.id, dia: i.dia, estado: i.estado, hecho: i.hecho }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) throw new Error(body.error || `Error ${res.status}`);
      const despues = cuenta(data.hoy, i.canal).hechos;
      if (hechosAntes < data.meta.min && despues >= data.meta.min) {
        toast(`Meta de hoy cumplida en ${i.canal === 'jefferson' ? 'Jefferson' : 'Xapiensys'}`);
        confeti();
        return false;
      }
      return true;
    } catch (err) {
      Object.assign(i, antes);
      renderAll();
      toast(`No se guardó: ${err instanceof Error ? err.message : 'error'}`, 'error');
      if (err instanceof Error && /Sesión/.test(err.message)) location.href = '/admin/login';
      return false;
    }
  };

  const copiar = async (texto: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      toast(ok);
    } catch {
      toast('El navegador no dejó copiar', 'error');
    }
  };

  const planParaClaude = () => {
    const out = [`Agenda ${data.file} (semana del ${data.inicio}). Así quedó en el panel:`, ''];
    for (const c of ['xapiensys', 'jefferson']) {
      out.push(`## ${c}`);
      for (const d of data.dias) {
        const l = delDia(d, c).filter((i) => i.estado === 'elegido');
        out.push(
          `- ${d}: ${l.map((i) => `${i.id} ${i.titulo}${i.hecho ? ' [hecho]' : ''}${i.dia !== i.diaOriginal ? ` (movido desde ${i.diaOriginal})` : ''}`).join(' · ') || '(nada elegido)'}`,
        );
      }
      const desc = data.ideas.filter((i) => i.canal === c && i.estado === 'descartado');
      if (desc.length) out.push(`- Descartados: ${desc.map((i) => i.id).join(', ')}`);
      out.push('');
    }
    out.push(
      'Escribe las fichas completas (guiones/_plantilla.md) de los elegidos de hoy y mañana que no tengan ficha, y propón reemplazos para los descartados.',
    );
    return out.join('\n');
  };

  // ---------- eventos ----------
  root.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-act],[data-canal],[data-dia]');
    if (!t || !root.contains(t)) return;
    if (t.classList.contains('ag-tab') && t.dataset['canal']) {
      canal = t.dataset['canal'];
      localStorage.setItem(CANAL_KEY, canal);
      renderAll();
      return;
    }
    if (t.classList.contains('ag-dayb') && t.dataset['dia']) {
      dia = t.dataset['dia'];
      renderAll();
      return;
    }
    const act = t.dataset['act'];
    const i = data.ideas.find((x) => x.id === t.dataset['id']);
    if (act === 'cerrar') return sheet?.close();
    if (!i) return;
    if (act === 'leer') return abrir(i.id);
    if (act === 'copiar') return void copiar(guionPlano(i), 'Guion copiado');
    if (act === 'elegir') {
      if (cuenta(i.dia, i.canal).elegidos >= data.meta.max)
        toast(`Ya hay ${data.meta.max} elegidos ese día: es el máximo de la meta`, 'error');
      return void guardar(i, { estado: 'elegido' });
    }
    if (act === 'quitar') return void guardar(i, { estado: 'candidato' });
    if (act === 'descartar') return void guardar(i, { estado: 'descartado' });
    if (act === 'recuperar') return void guardar(i, { estado: 'candidato' });
    if (act === 'hecho') return void guardar(i, { hecho: !i.hecho });
  });
  root.addEventListener('change', (e) => {
    const s = e.target as HTMLSelectElement;
    if (s.dataset['act'] !== 'mover') return;
    const i = data.ideas.find((x) => x.id === s.dataset['id']);
    if (!i || s.value === i.dia) return;
    const destino = s.value;
    void guardar(i, { dia: destino }).then(
      (ok) => ok && toast(`Movido al ${fecha(destino, { weekday: 'long', day: 'numeric' })}`),
    );
  });
  $('ag-strip')?.addEventListener('keydown', (e) => {
    const k = data.dias.indexOf(dia);
    const n = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : -1;
    if (n < 0 || n >= data.dias.length || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    dia = data.dias[n]!;
    renderAll();
    root.querySelector<HTMLButtonElement>(`.ag-dayb[data-dia="${dia}"]`)?.focus();
  });
  $('ag-copy-plan')?.addEventListener(
    'click',
    () => void copiar(planParaClaude(), 'Plan copiado: pégalo en Claude'),
  );

  renderAll();
  root.querySelector<HTMLElement>('.ag-dayb[aria-selected="true"]')?.scrollIntoView({
    block: 'nearest',
    inline: 'center',
  });
}
