/**
 * Lee la marca de un negocio desde el HTML de su propia página: nombre, teléfono, dirección,
 * redes, color, logo, fotos y texto. Función pura (sin red ni DOM) para poder probarla sola;
 * la descarga segura vive en src/lib/server/remote.ts.
 */
export interface BrandRead {
  title: string | null;
  description: string | null;
  phones: string[];
  address: string | null;
  socials: string[];
  color: string | null;
  /** Candidatos ordenados del más probable al menos. */
  logos: string[];
  images: string[];
  /** Texto visible, recortado: solo para que la IA redacte con datos reales. */
  text: string;
}

const entities: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ntilde: 'ñ',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  Ntilde: 'Ñ',
  iexcl: '¡',
  iquest: '¿',
  middot: '·',
  ndash: '–',
  mdash: '—',
};
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e: string) => {
    if (e[0] !== '#') return entities[e] ?? all;
    const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : all;
  });
const tidy = (s: string | null | undefined, max: number) =>
  s ? decode(s).replace(/\s+/g, ' ').trim().slice(0, max) || null : null;

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))
    out[m[1]!.toLowerCase()] ??= decode(m[2] ?? m[3] ?? m[4] ?? '');
  return out;
}

/** El candidato más ancho de un srcset sin pasar de 2000 px. */
function widest(srcset: string | undefined): string | null {
  if (!srcset) return null;
  const list = srcset
    .split(/,\s+/)
    .map((p) => p.trim().split(/\s+/))
    .map(([u, w]) => ({ u: u ?? '', w: parseFloat(w ?? '1') || 1 }))
    .filter((c) => c.u && !(c.w > 2000));
  return list.sort((a, b) => b.w - a.w)[0]?.u ?? null;
}

const socialHost =
  /^(www\.|m\.|es-la\.|web\.)?(facebook\.com|instagram\.com|tiktok\.com|youtube\.com)$/i;
const notProfile =
  /\/(sharer|share|intent|plugins|dialog|tr|p|reel|reels|watch|embed|hashtag)(\/|\.php|\?|$)/i;

const junk =
  /sprite|pixel|tracking|loader|loading|placeholder|blank|spacer|avatar|gravatar|emoji|flag|captcha|badge|whatsapp|facebook|instagram|tiktok|youtube|google|visa|mastercard|yape|plin/i;

interface Ld {
  [k: string]: unknown;
}
function ldNodes(html: string): Ld[] {
  const out: Ld[] = [];
  const walk = (v: unknown, depth = 0) => {
    if (depth > 6 || typeof v !== 'object' || v === null) return;
    if (Array.isArray(v)) return v.forEach((x) => walk(x, depth + 1));
    out.push(v as Ld);
    walk((v as Ld)['@graph'], depth + 1);
  };
  for (const m of html.matchAll(
    /<script[^>]+application\/ld\+json[^>]*>([\s\S]{2,60000}?)<\/script>/gi,
  )) {
    try {
      walk(JSON.parse(m[1]!.trim()));
    } catch {
      /* JSON-LD roto: se ignora */
    }
  }
  return out;
}
const asUrls = (v: unknown): string[] =>
  typeof v === 'string'
    ? [v]
    : Array.isArray(v)
      ? v.flatMap(asUrls)
      : typeof v === 'object' && v !== null
        ? asUrls((v as Ld).url ?? (v as Ld).contentUrl)
        : [];

export function readBrand(html: string, pageUrl: string): BrandRead {
  const src = html.slice(0, 2_000_000).replace(/<!--[\s\S]*?-->/g, '');
  const abs = (u: string | null | undefined): string | null => {
    if (!u || /^(data|blob|javascript):/i.test(u.trim())) return null;
    try {
      const url = new URL(u.trim(), pageUrl);
      return /^https?:$/.test(url.protocol) && url.href.length <= 1500 ? url.href : null;
    } catch {
      return null;
    }
  };

  const meta: Record<string, string> = {};
  for (const m of src.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const k = (a.property ?? a.name ?? '').toLowerCase();
    if (k && a.content) meta[k] ??= a.content;
  }
  const ld = ldNodes(src);
  const biz = ld.find((n) => n.telephone || n.address || n.openingHours) ?? {};

  const logos: string[] = [];
  const images: string[] = [];
  const add = (list: string[], u: string | null) => {
    if (u && !list.includes(u)) list.push(u);
  };

  for (const n of ld) for (const u of asUrls(n.logo)) add(logos, abs(u));
  add(images, abs(meta['og:image:secure_url'] ?? meta['og:image'] ?? meta['twitter:image']));
  for (const u of asUrls(biz.image)) add(images, abs(u));

  // Sin scripts: ahí hay plantillas y anuncios. `noscript` sí: guarda las fotos de carga diferida.
  const markup = src.replace(/<script\b[\s\S]*?<\/script>/gi, ' ');
  for (const m of markup.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const url = abs(
      widest(a.srcset ?? a['data-srcset'] ?? a['data-lazy-srcset']) ??
        a['data-src'] ??
        a['data-lazy-src'] ??
        a['data-original'] ??
        a.src,
    );
    if (!url) continue;
    const hint = `${a.class ?? ''} ${a.id ?? ''} ${a.alt ?? ''} ${url.split('/').pop() ?? ''}`;
    if (/logo|brand|marca/i.test(hint) && !/client|partner|aliad/i.test(hint)) {
      add(logos, url);
      continue;
    }
    if (/\.(svg|gif|ico)(\?|$)/i.test(url) || junk.test(hint)) continue;
    const w = Number(a.width);
    const h = Number(a.height);
    if ((w && w < 200) || (h && h < 150)) continue;
    add(images, url);
  }
  for (const m of src.matchAll(/background(?:-image)?\s*:[^;"']*url\((['"]?)([^)'"]+)\1\)/gi)) {
    const url = abs(decode(m[2]!));
    if (url && /\.(jpe?g|png|webp)(\?|$)/i.test(url) && !junk.test(url)) add(images, url);
  }
  for (const m of src.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    if (/apple-touch-icon/i.test(a.rel ?? '')) add(logos, abs(a.href));
  }

  const phones: string[] = [];
  const addPhone = (raw: unknown) => {
    const digits = String(raw ?? '').replace(/\D/g, '');
    const local = digits.replace(/^(00)?51(?=9\d{8}$|1\d{7}$)/, '');
    if (local.length >= 7 && local.length <= 12 && !phones.includes(local)) phones.push(local);
  };
  const socials: string[] = [];
  for (const m of src.matchAll(/<a\b[^>]*>/gi)) {
    const href = attrs(m[0]).href;
    if (!href) continue;
    const wa = href.match(/(?:wa\.me\/|[?&]phone=)\+?(\d{8,15})/i);
    if (wa) addPhone(wa[1]);
    else if (/^tel:/i.test(href)) addPhone(href.slice(4));
    const url = abs(href);
    if (!url) continue;
    const { hostname, pathname, search } = new URL(url);
    if (!socialHost.test(hostname) || pathname.length < 2 || notProfile.test(pathname + search))
      continue;
    const profile = pathname === '/profile.php' ? url : `https://${hostname}${pathname}`;
    if (!socials.some((s) => new URL(s).hostname === hostname)) socials.push(profile);
  }
  addPhone(biz.telephone);
  // Los celulares primero: son los que tienen WhatsApp.
  phones.sort((a, b) => Number(/^9\d{8}$/.test(b)) - Number(/^9\d{8}$/.test(a)));

  const addr = biz.address as Ld | string | undefined;
  const address =
    typeof addr === 'string'
      ? tidy(addr, 160)
      : addr
        ? tidy([addr.streetAddress, addr.addressLocality].filter(Boolean).join(', '), 160)
        : null;

  const color = (meta['theme-color'] ?? meta['msapplication-tilecolor'] ?? '').trim();
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  const full = hex && (hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex).toLowerCase();

  const text = decode(
    src
      .replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3000);

  return {
    title:
      tidy(typeof biz.name === 'string' ? biz.name : null, 80) ??
      tidy(meta['og:site_name'], 80) ??
      tidy(meta['og:title'] ?? src.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 80),
    description: tidy(meta['og:description'] ?? meta.description, 300),
    phones: phones.slice(0, 4),
    address,
    socials: socials.slice(0, 4),
    // Blanco, negro y grises no son «el color de la marca».
    color: full && !isGray(full) ? `#${full}` : null,
    logos: logos.slice(0, 4),
    images: images.slice(0, 24),
    text,
  };
}

const plainText = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const generic =
  /^(restaurante?s?|cevicheria|polleria|cafeteria|cafe|bar|clinica|consultorio|dental|centro|ferreteria|taller|mecanico|tienda|bodega|minimarket|salon|spa|barberia|academia|colegio|estudio|servicios?|grupo|empresa|los|las|del|the|sac|eirl|srl|peru|lima)$/;

/** ¿La página habla de este negocio? `false` suele ser un dominio vencido que tomó otro. */
export function mentions(b: BrandRead, name: string): boolean {
  const words = plainText(name)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !generic.test(w));
  if (!words.length) return true;
  const page = plainText(`${b.title ?? ''} ${b.description ?? ''} ${b.text}`);
  const glued = page.replace(/[^a-z0-9]+/g, '');
  const hits = words.filter((w) => page.includes(w)).length;
  return hits * 2 >= words.length || glued.includes(words.join(''));
}

function isGray(hex: string): boolean {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
  return Math.max(r, g, b) - Math.min(r, g, b) < 24;
}

/** «Ceviche clásico … S/ 28.50» por línea → nombre y precio. Sin precio, queda «Consultar». */
export function parseItems(text: string): { name: string; price?: number }[] {
  const out: { name: string; price?: number }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^[\s•*·–-]+/, '').trim();
    if (line.length < 2) continue;
    const m = line.match(
      /^(.*?)[\s.…:–—|-]*(?:S\/\.?\s*(\d{1,5}(?:[.,]\d{1,2})?)|(?:^|\s)(\d{1,5}(?:[.,]\d{1,2})?))\s*(?:soles)?\s*$/i,
    );
    const name = (m?.[1] || line)
      .replace(/[\s.…:–—|-]+$/, '')
      .trim()
      .slice(0, 60);
    const price = m ? Number((m[2] ?? m[3])!.replace(',', '.')) : NaN;
    if (name.length < 2) continue;
    out.push(Number.isFinite(price) ? { name, price } : { name });
  }
  return out;
}
