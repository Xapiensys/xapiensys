/**
 * Acceso VIP a las apps, lado cliente (sin dependencias: va en el bundle).
 * Aquí NO está la clave: /api/vip la valida en el servidor y devuelve los enlaces. El navegador
 * guarda solo esos enlaces y la hora (nunca la clave) en localStorage.
 *
 * Contrato con el HTML (todo se renderiza en build, sin href):
 * - `a[data-vip-link="<app>:<plataforma>"]`: recibe el href al desbloquear; oculto mientras tanto.
 * - `[data-vip-locked]`: visible solo sin acceso VIP (precio, «Comprar», «Tengo clave»).
 * - `[data-vip-unlocked]`: visible solo con acceso VIP («Cerrar sesión VIP», panel de apps).
 * - `[data-vip-open]` abre el modal; `[data-vip-logout]` vuelve a bloquear.
 */
export type VipPlatform = 'web' | 'android' | 'windows';

export interface VipLink {
  platform: VipPlatform;
  label: string;
  url: string;
  kind: 'open' | 'download';
}

/** Enlaces por app (id de contenido, o `x-quote`). */
export type VipLinks = Record<string, VipLink[]>;

/** X-Quote como app del bono (sus URLs viven solo en el servidor). */
export const xQuoteApp = {
  id: 'x-quote',
  name: 'X-Quote',
  short: 'Cotizaciones con materiales, mano de obra y margen, en PDF.',
  platforms: [
    { platform: 'web', label: 'Abrir en el navegador', kind: 'open' },
    { platform: 'android', label: 'Descargar APK', kind: 'download' },
    { platform: 'windows', label: 'Descargar para PC', kind: 'download' },
  ],
} as const satisfies {
  id: string;
  name: string;
  short: string;
  platforms: readonly Omit<VipLink, 'url'>[];
};

const STORAGE_KEY = 'xp-vip';
/** El desbloqueo caduca: pasado este tiempo se vuelve a pedir la clave. */
const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PLATFORMS: readonly VipPlatform[] = ['web', 'android', 'windows'];

/** Solo https: absolutos o rutas del propio sitio (nada de javascript:, data: ni //host). */
function safeUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 500) return null;
  if (/^\/(?!\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Valida la forma de los enlaces (de la API o de localStorage). */
export function parseLinks(raw: unknown): VipLinks | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const out: VipLinks = {};
  for (const [app, list] of Object.entries(raw)) {
    if (!/^[a-z0-9-]{1,40}$/.test(app) || !Array.isArray(list)) return null;
    const links: VipLink[] = [];
    for (const item of list as unknown[]) {
      if (typeof item !== 'object' || item === null) return null;
      const { platform, label, url, kind } = item as Record<string, unknown>;
      const safe = safeUrl(url);
      if (
        !safe ||
        !PLATFORMS.includes(platform as VipPlatform) ||
        typeof label !== 'string' ||
        (kind !== 'open' && kind !== 'download')
      ) {
        return null;
      }
      links.push({ platform: platform as VipPlatform, label, url: safe, kind });
    }
    out[app] = links;
  }
  return Object.keys(out).length > 0 ? out : null;
}

export function readVip(): VipLinks | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { v?: unknown; at?: unknown; links?: unknown };
    const fresh = typeof data.at === 'number' && Date.now() - data.at < TTL_MS;
    const links = data.v === 1 && fresh ? parseLinks(data.links) : null;
    if (!links) localStorage.removeItem(STORAGE_KEY);
    return links;
  } catch {
    return null;
  }
}

export function saveVip(links: VipLinks): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, at: Date.now(), links }));
  } catch {
    // Modo privado sin almacenamiento: el acceso dura hasta recargar.
  }
}

export function clearVip(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nada que borrar.
  }
}

/**
 * Pone la página en modo VIP (con `links`) o público (`null`). Los href se asignan como
 * propiedad del DOM: nunca se inserta HTML con los valores.
 */
export function applyVip(links: VipLinks | null, root: ParentNode = document): void {
  root.querySelectorAll<HTMLAnchorElement>('a[data-vip-link]').forEach((a) => {
    const [app, platform] = (a.dataset.vipLink ?? '').split(':');
    const link = links?.[app ?? '']?.find((l) => l.platform === platform);
    if (link) {
      a.href = link.url;
      if (link.kind === 'open' && /^https:/.test(link.url)) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      a.hidden = false;
    } else {
      a.removeAttribute('href');
      a.hidden = true;
    }
  });
  // Quien ya tenía acceso web puede mantenerlo y renovar los nuevos enlaces sin cerrar sesión.
  root.querySelectorAll<HTMLElement>('[data-prompta-renew]').forEach((el) => {
    el.hidden = !links?.prompta || links.prompta.some((item) => item.platform === 'windows');
  });
  root.querySelectorAll<HTMLElement>('[data-vip-locked]').forEach((el) => {
    el.hidden = Boolean(links);
  });
  root.querySelectorAll<HTMLElement>('[data-vip-unlocked]').forEach((el) => {
    el.hidden = !links;
  });
}
