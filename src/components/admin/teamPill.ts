/**
 * Barra sutil del equipo en la web pública. Solo existe para Jefferson con sesión abierta:
 * sin la pista `xp_team` no se hace ninguna petición, y el servidor vuelve a validar la sesión.
 * Se arma con DOM (sin style="" en línea, por la CSP).
 */
import './teamPill.css';

type Today = { visitors: number; views: number; leads: number } | null;
const KEY = 'xp_team_pill';
const TTL = 60_000;

const hasHint = () => document.cookie.split('; ').some((c) => c === 'xp_team=1');

async function load(): Promise<{ ok: boolean; today: Today }> {
  try {
    const cached = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as {
      at: number;
      today: Today;
    } | null;
    if (cached && Date.now() - cached.at < TTL) return { ok: true, today: cached.today };
  } catch {
    // caché ilegible: se pide de nuevo
  }
  const res = await fetch('/api/admin/pill', { credentials: 'same-origin', cache: 'no-store' });
  if (res.status !== 200) {
    sessionStorage.removeItem(KEY);
    return { ok: false, today: null };
  }
  const { today } = (await res.json()) as { today: Today };
  sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), today }));
  return { ok: true, today };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') {
  const n = document.createElement(tag);
  n.className = cls;
  if (text) n.textContent = text;
  return n;
}

function render(today: Today) {
  document.querySelector('.team-pill')?.remove();
  const root = el('div', 'team-pill');
  root.setAttribute('role', 'navigation');
  root.setAttribute('aria-label', 'Panel del equipo');

  const toggle = el('button', 'team-pill__toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'team-pill-menu');
  const dot = el('span', 'team-pill__dot');
  dot.setAttribute('aria-hidden', 'true');
  const label = el('span', '', today ? `${today.visitors} hoy` : 'Panel');
  toggle.append(dot, label);
  toggle.setAttribute(
    'aria-label',
    today
      ? `Panel del equipo: ${today.visitors} visitantes hoy, ${today.leads} leads`
      : 'Panel del equipo',
  );

  const menu = el('div', 'team-pill__menu');
  menu.id = 'team-pill-menu';
  menu.hidden = true;
  if (today) {
    const stats = el('p', 'team-pill__stats');
    const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    stats.textContent = `Hoy · ${pl(today.visitors, 'visitante', 'visitantes')} · ${pl(today.views, 'vista', 'vistas')} · ${pl(today.leads, 'lead', 'leads')}`;
    menu.append(stats);
  }
  for (const [href, txt] of [
    ['/admin/agenda', 'Agenda'],
    ['/admin/guiones', 'Guiones'],
    ['/admin/estadisticas', 'Estadísticas'],
    ['/admin', 'Leads'],
  ] as const) {
    const a = el('a', 'team-pill__link', txt);
    a.href = href;
    a.setAttribute('data-astro-reload', '');
    menu.append(a);
  }

  const close = () => {
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  };
  toggle.addEventListener('click', () => {
    const open = menu.hidden;
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      close();
      toggle.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!root.contains(e.target as Node)) close();
  });

  root.append(menu, toggle);
  document.body.append(root);
}

export function bootTeamPill() {
  document.addEventListener('astro:page-load', () => {
    if (!hasHint()) return;
    void load()
      .then(({ ok, today }) => {
        if (ok) render(today);
      })
      .catch(() => {});
  });
}
