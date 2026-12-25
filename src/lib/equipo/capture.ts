/**
 * Lectura de capturas de Google Maps sin API (docs/PITCH_PLAN.md §1.2, versión sin Google Cloud):
 * el JSON que produce `scripts/maps/capturar.mjs` o un CSV exportado de cualquier herramienta
 * (extensiones de navegador, hojas de cálculo). Los encabezados se reconocen en español o inglés.
 */
import { z } from 'zod';

export interface CaptureRecord {
  name: string;
  category: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviews: number | null;
  mapsUrl: string | null;
  hours: string[];
  /** Fotos públicas del local en Maps, sin sufijo de tamaño. */
  photos: string[];
  lat: number | null;
  lng: number | null;
}

/** Encabezado normalizado → campo. El primero que aparezca gana. */
const headerMap: Record<string, keyof CaptureRecord> = {
  nombre: 'name',
  name: 'name',
  title: 'name',
  titulo: 'name',
  negocio: 'name',
  'business name': 'name',
  categoria: 'category',
  category: 'category',
  rubro: 'category',
  type: 'category',
  tipo: 'category',
  'main category': 'category',
  direccion: 'address',
  address: 'address',
  'full address': 'address',
  ubicacion: 'address',
  telefono: 'phone',
  phone: 'phone',
  'phone number': 'phone',
  celular: 'phone',
  whatsapp: 'phone',
  web: 'website',
  website: 'website',
  'sitio web': 'website',
  url: 'website',
  'pagina web': 'website',
  rating: 'rating',
  calificacion: 'rating',
  estrellas: 'rating',
  stars: 'rating',
  puntuacion: 'rating',
  reviews: 'reviews',
  resenas: 'reviews',
  'reviews count': 'reviews',
  opiniones: 'reviews',
  'review count': 'reviews',
  maps: 'mapsUrl',
  mapsurl: 'mapsUrl',
  'maps url': 'mapsUrl',
  'google maps': 'mapsUrl',
  link: 'mapsUrl',
  'place url': 'mapsUrl',
  enlace: 'mapsUrl',
  horario: 'hours',
  hours: 'hours',
  'opening hours': 'hours',
  fotos: 'photos',
  photos: 'photos',
  images: 'photos',
  imagenes: 'photos',
  lat: 'lat',
  latitude: 'lat',
  latitud: 'lat',
  lng: 'lng',
  lon: 'lng',
  longitude: 'lng',
  longitud: 'lng',
};

const norm = (h: string) =>
  h
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');

/** CSV RFC 4180 (comillas, comas y saltos dentro de comillas). Detecta `;` como separador. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const firstLine = src.slice(0, src.indexOf('\n') === -1 ? undefined : src.indexOf('\n'));
  const sep =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      if (row.some((v) => v.trim())) rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  row.push(cell);
  if (row.some((v) => v.trim())) rows.push(row);
  return rows;
}

const num = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const m = v.replace(/\s/g, '').match(/-?\d+(?:[.,]\d+)?/);
  if (!m) return null;
  const n = Number(m[0].replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/** «(1.234)» o «1,234 reseñas» → 1234. */
const count = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v) : null;
  if (typeof v !== 'string') return null;
  const digits = v.replace(/[^\d]/g, '');
  return digits ? Number(digits) : null;
};

const str = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const s = String(v).replace(/\s+/g, ' ').trim();
  return s ? s.slice(0, max) : null;
};

const url = (v: unknown): string | null => {
  const s = str(v, 600);
  if (!s) return null;
  const withProto = /^https?:\/\//i.test(s)
    ? s
    : /^[\w-]+(\.[\w-]+)+/.test(s)
      ? `https://${s}`
      : null;
  return withProto && z.url().safeParse(withProto).success ? withProto : null;
};

const days = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const dayShort = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/**
 * Horario de Maps (siete líneas, empezando por hoy) → «Lun–Vie 8 a. m.–5 p. m.». Si alguna línea
 * no se entiende, se devuelve tal cual: mejor largo que equivocado.
 */
export function compactHours(lines: string[]): string[] {
  const week: string[] = [];
  for (const line of lines) {
    const m = line.trim().match(/^([\p{L}]+)[\s:.]+(.+)$/u);
    const i = m ? days.indexOf(norm(m[1]!)) : -1;
    if (!m || i < 0) return lines;
    week[i] = m[2]!.replace(/\s+/g, ' ').trim();
  }
  if (week.filter(Boolean).length !== 7) return lines;
  const out: string[] = [];
  for (let i = 0; i < 7;) {
    let j = i;
    while (j < 6 && week[j + 1] === week[i]) j += 1;
    out.push(`${dayShort[i]}${j > i ? `–${dayShort[j]}` : ''} ${week[i]}`.slice(0, 60));
    i = j + 1;
  }
  return out;
}

/** Solo fotos servidas por Google Maps, sin avatares y sin el sufijo de tamaño. */
export function mapsPhotos(v: unknown): string[] {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[\s|]+/) : [];
  const ok = list.filter(
    (u): u is string =>
      typeof u === 'string' &&
      u.length < 700 &&
      /^https:\/\/lh\d\.(googleusercontent|ggpht)\.com\/(?!a-?\/)[\w./-]+/.test(u),
  );
  return [...new Set(ok.map((u) => u.split('=')[0]!))].slice(0, 6);
}

function toRecord(raw: Partial<Record<keyof CaptureRecord, unknown>>): CaptureRecord | null {
  const name = str(raw.name, 80);
  if (!name) return null;
  const mapsUrl = url(raw.mapsUrl);
  let website = url(raw.website);
  // Algunas exportaciones ponen el enlace de Maps en «url»: no es la web del negocio.
  if (website && /google\.[a-z.]+\/maps|goo\.gl\/maps|maps\.app\.goo\.gl/.test(website))
    website = null;
  const rating = num(raw.rating);
  const hours = Array.isArray(raw.hours)
    ? raw.hours
        .map((h) => str(h, 60))
        .filter((h): h is string => Boolean(h))
        .slice(0, 7)
    : (str(raw.hours, 400)
        ?.split(/\s*[|;]\s*/)
        .map((h) => h.slice(0, 60))
        .filter(Boolean)
        .slice(0, 7) ?? []);
  return {
    name,
    category: str(raw.category, 80),
    address: str(raw.address, 160),
    phone: str(raw.phone, 32),
    website,
    rating: rating !== null && rating >= 0 && rating <= 5 ? rating : null,
    reviews: count(raw.reviews),
    mapsUrl,
    hours: compactHours(hours),
    photos: mapsPhotos(raw.photos),
    lat: num(raw.lat),
    lng: num(raw.lng),
  };
}

export const MAX_IMPORT = 500;

/** Lee un JSON (arreglo de objetos) o un CSV. Devuelve registros válidos y cuántos se descartaron. */
export function readCapture(text: string): { records: CaptureRecord[]; skipped: number } {
  const trimmed = text.trim();
  let raws: Partial<Record<keyof CaptureRecord, unknown>>[] = [];
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as { items?: unknown }).items)
        ? (parsed as { items: unknown[] }).items
        : [];
    raws = list
      .filter((o): o is Record<string, unknown> => typeof o === 'object' && o !== null)
      .map((o) => {
        const out: Partial<Record<keyof CaptureRecord, unknown>> = {};
        for (const [k, v] of Object.entries(o)) {
          const field =
            headerMap[norm(k)] ?? (k in emptyRecord ? (k as keyof CaptureRecord) : undefined);
          if (field && out[field] === undefined) out[field] = v;
        }
        return out;
      });
  } else {
    const [header, ...rows] = parseCsv(trimmed);
    if (!header) return { records: [], skipped: 0 };
    const fields = header.map((h) => headerMap[norm(h)]);
    raws = rows.map((r) => {
      const out: Partial<Record<keyof CaptureRecord, unknown>> = {};
      r.forEach((v, i) => {
        const f = fields[i];
        if (f && out[f] === undefined && v.trim()) out[f] = v;
      });
      return out;
    });
  }
  const records: CaptureRecord[] = [];
  let skipped = 0;
  for (const raw of raws.slice(0, MAX_IMPORT)) {
    const rec = toRecord(raw);
    if (rec) records.push(rec);
    else skipped += 1;
  }
  return { records, skipped: skipped + Math.max(0, raws.length - MAX_IMPORT) };
}

const emptyRecord: Record<keyof CaptureRecord, null> = {
  name: null,
  category: null,
  address: null,
  phone: null,
  website: null,
  rating: null,
  reviews: null,
  mapsUrl: null,
  hours: null,
  photos: null,
  lat: null,
  lng: null,
};

/** Clave para no duplicar: el enlace de Maps sin parámetros, o nombre + dirección. */
export function dedupeKey(r: Pick<CaptureRecord, 'name' | 'address' | 'mapsUrl'>): string {
  const place =
    r.mapsUrl?.match(/\/maps\/place\/([^/?]+)/)?.[1] ??
    r.mapsUrl?.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i)?.[1];
  if (r.mapsUrl && /!1s0x/i.test(r.mapsUrl))
    return `maps:${r.mapsUrl.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i)![1]!.toLowerCase()}`;
  const base = `${r.name} ${r.address ?? place ?? ''}`;
  return `na:${norm(base)
    .replace(/[^a-z0-9 ]/g, '')
    .slice(0, 160)}`;
}
