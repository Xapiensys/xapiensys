/**
 * Interacción de /admin/guiones: máquina de ganchos, edición local (localStorage), puerta
 * interactiva, "Copiar cambios para Claude" y teleprompter. Todo es local al navegador:
 * la fuente de verdad sigue siendo el repo videos-agencia.
 */
type ClientGuion = {
  id: string;
  file: string;
  estado: string;
  puerta: Record<string, number>;
  ganchos: { var: string; voz: string }[];
  beats: { n: string; t: string; voz: string }[];
};
type Edits = {
  estado?: string;
  puerta?: Record<string, number>;
  ganchos?: Record<string, string>;
  beats?: Record<string, string>;
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T | null;
const plain = (s: string) => s.replace(/\*\*/g, '').replace(/`/g, '');
const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function slot() {
  const reel = $('reel');
  const spin = $<HTMLButtonElement>('spin');
  const fam = $('fam');
  if (!reel || !spin || !fam) return;
  const rows = [...document.querySelectorAll<HTMLTableRowElement>('tr[data-familia]')];
  if (!rows.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  spin.onclick = () => {
    spin.disabled = true;
    const pick = rows[Math.floor(Math.random() * rows.length)]!;
    let k = still ? 0 : 14;
    const tick = () => {
      if (k-- > 0) {
        reel.textContent = rows[Math.floor(Math.random() * rows.length)]!.dataset['familia'] ?? '';
        setTimeout(tick, 60 + (14 - k) * 12);
        return;
      }
      reel.textContent = pick.dataset['familia'] ?? '';
      fam.innerHTML = `<b>Plantilla:</b> ${esc(pick.dataset['plantilla'] ?? '')}<br><b>Ejemplo:</b> ${esc(pick.dataset['ejemplo'] ?? '')}`;
      rows.forEach((r) => r.classList.toggle('pick', r === pick));
      spin.disabled = false;
    };
    tick();
  };
}

function ficha() {
  const el = $('g-data');
  if (!el?.textContent) return;
  const g = JSON.parse(el.textContent) as ClientGuion;
  const KEY = `xp-guion:${g.id}`;
  const load = (): Edits => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Edits;
    } catch {
      return {};
    }
  };
  const ed = load();
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(ed));
    flag();
  };
  const toast = (t: string) => {
    const n = $('toast');
    if (n) n.textContent = t;
  };
  const dirty = () =>
    !!(
      (ed.estado && ed.estado !== g.estado) ||
      Object.keys(ed.ganchos ?? {}).length ||
      Object.keys(ed.beats ?? {}).length ||
      (ed.puerta && Object.entries(ed.puerta).some(([k, v]) => g.puerta[k] !== v))
    );
  const flag = () => {
    const f = $('edited');
    if (f) f.hidden = !dirty();
  };

  // Estado
  const estadoBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-estado]')];
  const paintEstado = () => {
    const cur = ed.estado ?? g.estado;
    estadoBtns.forEach((b) => {
      const on = b.dataset['estado'] === cur;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  };
  estadoBtns.forEach(
    (b) =>
      (b.onclick = () => {
        ed.estado = b.dataset['estado'] ?? g.estado;
        save();
        paintEstado();
      }),
  );
  paintEstado();

  // Puerta
  const puerta = () => ({ ...g.puerta, ...(ed.puerta ?? {}) });
  const gateBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-g]')];
  const paintGate = () => {
    const p = puerta();
    gateBtns.forEach((b) => {
      const on = p[b.dataset['g'] ?? ''] === Number(b.dataset['n']);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const total = Object.values(p).reduce((a, b) => a + b, 0);
    const bloqueo = ['G1', 'G2', 'G5'].filter((k) => !p[k]);
    const s = $('score');
    const v = $('verdict');
    if (s) s.textContent = `${total}/20`;
    if (v)
      v.textContent = bloqueo.length
        ? `No pasa: ${bloqueo.join(', ')} en 0.`
        : total >= 15
          ? 'Pasa la puerta. Se puede producir.'
          : `Faltan ${15 - total} puntos para producir.`;
  };
  gateBtns.forEach(
    (b) =>
      (b.onclick = () => {
        ed.puerta = { ...(ed.puerta ?? {}), [b.dataset['g'] ?? '']: Number(b.dataset['n']) };
        save();
        paintGate();
      }),
  );
  paintGate();

  // Textos editables
  const editable = [...document.querySelectorAll<HTMLElement>('.editable')];
  const origin = new Map<HTMLElement, string>();
  editable.forEach((n) => {
    origin.set(n, n.innerText.trim());
    const hook = n.dataset['hook'];
    const beat = n.dataset['beat'];
    const saved = hook ? ed.ganchos?.[hook] : beat ? ed.beats?.[beat] : undefined;
    if (saved !== undefined) {
      n.textContent = saved;
      n.classList.add('edited');
    }
    n.addEventListener('blur', () => {
      const txt = n.innerText.replace(/\s+/g, ' ').trim();
      const same = txt === origin.get(n)?.replace(/\s+/g, ' ');
      const bag = hook ? (ed.ganchos ??= {}) : (ed.beats ??= {});
      const k = hook ?? beat ?? '';
      if (same) delete bag[k];
      else bag[k] = txt;
      n.classList.toggle('edited', !same);
      save();
    });
  });
  flag();

  const copy = async (t: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(t);
      toast(ok);
    } catch {
      toast('El navegador no dejó copiar. Selecciona el texto a mano.');
    }
  };
  const vozHook = (v: string) =>
    ed.ganchos?.[v] ?? plain(g.ganchos.find((h) => h.var === v)?.voz ?? '');
  const vozBeat = (b: { n: string; voz: string }) => ed.beats?.[b.n] ?? plain(b.voz);

  $('cp-voz')?.addEventListener('click', () => {
    const t = g.beats.map((b) => vozBeat(b)).join('\n\n');
    void copy(t, 'Texto de voz copiado.');
  });
  $('cp-claude')?.addEventListener('click', () => {
    if (!dirty()) return toast('No hay cambios que pasar.');
    const L = [`Actualiza el guion guiones/${g.file} con estos cambios del panel:`];
    if (ed.estado && ed.estado !== g.estado) L.push(`- estado: ${g.estado} → ${ed.estado}`);
    for (const [k, v] of Object.entries(ed.ganchos ?? {})) L.push(`- Gancho ${k} (voz): "${v}"`);
    for (const [k, v] of Object.entries(ed.beats ?? {})) L.push(`- Beat ${k} (voz): "${v}"`);
    const p = Object.entries(ed.puerta ?? {}).filter(([k, v]) => g.puerta[k] !== v);
    if (p.length) L.push(`- Puerta: ${p.map(([k, v]) => `${k}=${v}`).join(', ')}`);
    L.push('Revisa la puerta de calidad y regenera el panel.');
    void copy(L.join('\n'), 'Copiado. Pégalo en Claude.');
  });
  $('reset')?.addEventListener('click', () => {
    if (!confirm('¿Descartar los cambios de este guion en este navegador?')) return;
    localStorage.removeItem(KEY);
    location.reload();
  });

  teleprompter(g, vozHook, vozBeat);
}

function teleprompter(
  g: ClientGuion,
  vozHook: (v: string) => string,
  vozBeat: (b: { n: string; voz: string }) => string,
) {
  const tp = $('tp');
  const view = $('tp-view');
  const text = $('tp-text');
  const count = $('tp-count');
  const sel = $<HTMLSelectElement>('tp-hook');
  const playB = $<HTMLButtonElement>('tp-play');
  const wpsEl = $('tp-wps');
  const clock = $('tp-clock');
  if (!tp || !view || !text || !count || !sel || !playB || !wpsEl || !clock) return;

  let wps = 2.5;
  let y = 0;
  let playing = false;
  let last = 0;
  let elapsed = 0;
  let raf = 0;
  let opener: HTMLElement | null = null;

  const build = () => {
    const parts = g.beats.map((b, i) =>
      i === 0
        ? { n: `${b.n} · gancho ${sel.value}`, voz: vozHook(sel.value) }
        : { n: b.n, voz: vozBeat(b) },
    );
    text.innerHTML = parts
      .map((p) => `<p><span class="beat">${esc(p.n)}</span>${esc(p.voz)}</p>`)
      .join('');
    y = view.clientHeight * 0.38;
    elapsed = 0;
    place();
  };
  const words = () => (text.innerText.match(/[\p{L}\d]+/gu) ?? []).length || 1;
  const place = () => {
    text.style.transform = `translateY(${y}px)`;
    const mark = view.clientHeight * 0.38;
    for (const p of text.querySelectorAll('p')) {
      const top = p.offsetTop + y;
      p.classList.toggle('cur', top <= mark + 4 && top + p.offsetHeight > mark);
    }
    const s = Math.floor(elapsed);
    clock.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const frame = (t: number) => {
    if (!playing) return;
    const dt = (t - last) / 1000;
    last = t;
    elapsed += dt;
    const pxPerS = (text.scrollHeight / words()) * wps;
    y -= pxPerS * dt;
    if (y < -text.scrollHeight + view.clientHeight * 0.3) {
      stop();
      playB.textContent = 'Fin';
    }
    place();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    playing = false;
    cancelAnimationFrame(raf);
    playB.textContent = 'Seguir';
  };
  const start = () => {
    let n = 3;
    count.hidden = false;
    count.textContent = String(n);
    const t = setInterval(() => {
      n--;
      if (n > 0) {
        count.textContent = String(n);
        return;
      }
      clearInterval(t);
      count.hidden = true;
      playing = true;
      playB.textContent = 'Pausa';
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }, 700);
  };
  const paintWps = () => (wpsEl.textContent = `${wps.toFixed(1)} pal/s`);
  const close = () => {
    stop();
    tp.hidden = true;
    document.body.style.overflow = '';
    opener?.focus();
  };

  $('tp-open')?.addEventListener('click', (e) => {
    opener = e.currentTarget as HTMLElement;
    tp.hidden = false;
    document.body.style.overflow = 'hidden';
    playB.textContent = 'Iniciar';
    build();
    playB.focus();
  });
  $('tp-close')?.addEventListener('click', close);
  $('tp-restart')?.addEventListener('click', () => {
    stop();
    playB.textContent = 'Iniciar';
    build();
  });
  $('tp-slow')?.addEventListener('click', () => {
    wps = Math.max(1.2, wps - 0.2);
    paintWps();
  });
  $('tp-fast')?.addEventListener('click', () => {
    wps = Math.min(4.5, wps + 0.2);
    paintWps();
  });
  sel.addEventListener('change', () => {
    stop();
    playB.textContent = 'Iniciar';
    build();
  });
  playB.addEventListener('click', () => {
    if (playing) return stop();
    if (playB.textContent === 'Fin') build();
    start();
  });
  tp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === ' ' && e.target === tp) {
      e.preventDefault();
      playB.click();
    }
  });
  paintWps();
}

export function bootGuiones() {
  slot();
  ficha();
}
