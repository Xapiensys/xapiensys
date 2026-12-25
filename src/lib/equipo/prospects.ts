/**
 * Reglas de prospección (F11 · ADMIN): rubros, zonas, estados, puntaje y ruta.
 * Funciones puras, sin BD: se prueban solas y las usa el servidor y el panel.
 */
import type { RubroId } from '../pitch/contract';

/** Zonas de arranque (decisión de Jefferson, 2026-12-14). */
export const targetDistricts = ['Villa El Salvador', 'San Juan de Miraflores'] as const;

export const prospectStatuses = [
  'nuevo',
  'en_ruta',
  'visitado',
  'demo',
  'interesado',
  'propuesta',
  'ganado',
  'perdido',
  'no_volver',
] as const;
export type ProspectStatus = (typeof prospectStatuses)[number];

export const prospectStatusLabels: Record<ProspectStatus, string> = {
  nuevo: 'Nuevo',
  en_ruta: 'En ruta',
  visitado: 'Visitado',
  demo: 'Demo mostrada',
  interesado: 'Interesado',
  propuesta: 'Propuesta',
  ganado: 'Ganado',
  perdido: 'Perdido',
  no_volver: 'No volver',
};

/** Resultado de una visita (dos toques desde el celular). */
export const visitOutcomes = [
  'cerrado',
  'no_estaba',
  'demo_vista',
  'interesado',
  'volver',
  'ganado',
  'perdido',
] as const;
export type VisitOutcome = (typeof visitOutcomes)[number];

export const visitOutcomeLabels: Record<VisitOutcome, string> = {
  cerrado: 'Local cerrado',
  no_estaba: 'No estaba quien decide',
  demo_vista: 'Vio la demo',
  interesado: 'Interesado',
  volver: 'Volver otro día',
  ganado: 'Compró',
  perdido: 'No le interesa',
};

/** Estado al que pasa el objetivo según el resultado de la visita. */
export const statusAfterVisit: Record<VisitOutcome, ProspectStatus> = {
  cerrado: 'en_ruta',
  no_estaba: 'visitado',
  demo_vista: 'demo',
  interesado: 'interesado',
  volver: 'visitado',
  ganado: 'ganado',
  perdido: 'perdido',
};

export const lostReasons = ['precio', 'no_decide', 'ya_tiene', 'no_interesa', 'despues'] as const;
export const lostReasonLabels: Record<(typeof lostReasons)[number], string> = {
  precio: 'Precio',
  no_decide: 'No decide él/ella',
  ya_tiene: 'Ya tiene algo parecido',
  no_interesa: 'No le ve uso',
  despues: 'Más adelante',
};

const strip = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const rubroRules: [RubroId, RegExp][] = [
  [
    'construccion',
    /ferret|construc|materiales|cemento|pintur|electric|gasfit|sanitari|vidrier|maderer|melamin|cerraj|soldad|fierr/,
  ],
  [
    'automotriz',
    /taller|mecanic|automo|autopart|repuest|llant|neumat|lubric|motos?\b|lavado de (auto|carro)|planchado|carrocer|vulcaniz/,
  ],
  [
    'salud',
    /clinic|consultor|medic|dental|dentist|odonto|policlin|laborator|optic|farmac|botica|veterin|obstetr|psicolog|fisioter|pediatr|ginecol/,
  ],
  [
    'gastronomia',
    /restaur|cevich|marisq|polleri|chifa|cafe|panader|pasteler|comida|pizz|hamburg|juguer|anticuch|parrill/,
  ],
  ['belleza', /peluquer|salon de belleza|barber|spa\b|estetic|unas|manicur|cosmet/],
  ['educacion', /academ|coleg|escuela|institut|nido|cuna|idioma|preuniversit|tutor/],
  ['profesional', /abogad|contad|notari|estudio jurid|asesor|consultor[ií]a|arquitect|inmobili/],
  [
    'comercio',
    /tienda|bodega|minimarket|market|comercial|distribuid|libreri|bazar|boutique|ropa|calzad|zapater|celular|regalo|jugueter|ferias?|abarrot|mayorista|importad/,
  ],
];

/** Rubro a partir de la categoría de Maps (y el nombre como respaldo). */
export function classifyRubro(category: string | null | undefined, name = ''): RubroId {
  const text = strip(`${category ?? ''} ${name}`);
  for (const [id, rx] of rubroRules) if (rx.test(text)) return id;
  return 'otro';
}

/** Distrito a partir de la dirección: primero las zonas objetivo, luego el penúltimo tramo. */
export function guessDistrict(address: string | null | undefined): string | null {
  if (!address) return null;
  const a = strip(address);
  for (const d of targetDistricts) if (a.includes(strip(d))) return d;
  const known = [
    'Lima',
    'Surquillo',
    'Chorrillos',
    'Lurin',
    'Pachacamac',
    'Villa Maria del Triunfo',
    'San Borja',
    'Surco',
    'Santiago de Surco',
    'Miraflores',
    'Barranco',
    'Ate',
    'La Molina',
    'Comas',
    'Los Olivos',
    'San Martin de Porres',
    'Independencia',
    'San Juan de Lurigancho',
    'El Agustino',
    'Callao',
  ];
  // Los más largos primero: «San Juan de Lurigancho» antes que «Lima».
  for (const d of known.sort((x, y) => y.length - x.length)) if (a.includes(strip(d))) return d;
  return null;
}

/**
 * Celular peruano (9 dígitos que empiezan en 9, con o sin 51): el único al que se le puede escribir
 * por WhatsApp. Los fijos de Lima (01 + 7 dígitos) que publica Maps solo sirven para llamar.
 */
export function isMobilePe(phone: string | null | undefined): boolean {
  if (!phone) return false;
  return /^(51)?9\d{8}$/.test(phone.replace(/\D/g, ''));
}

export interface ScoreInput {
  rubro: RubroId;
  district: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviews: number | null;
  /** −10 a +10: lo que el vendedor ve en la calle y Maps no dice. */
  manualAdjust: number;
}

export interface ScorePart {
  key: 'encaje' | 'capacidad' | 'contacto' | 'zona' | 'manual';
  label: string;
  points: number;
  max: number;
  why: string;
}

export type Priority = 'A' | 'B' | 'C';

/** Productos que encajan, del más fuerte al más débil. Ids de src/content/ofertas. */
export function productFit(i: Pick<ScoreInput, 'rubro' | 'website' | 'reviews'>): string[] {
  const fit = new Set<string>();
  if (!i.website) fit.add('web-express');
  if (i.rubro === 'construccion' || i.rubro === 'automotriz') fit.add('x-quote');
  // Todo negocio con clientes que preguntan gana con X-Sales; va antes si ya tiene volumen.
  if ((i.reviews ?? 0) >= 30 || ['salud', 'gastronomia', 'belleza'].includes(i.rubro))
    fit.add('x-sales');
  fit.add('x-sales');
  if (['comercio', 'gastronomia', 'belleza', 'salud'].includes(i.rubro)) fit.add('x-studio');
  return [...fit];
}

const rubroCapacity: Record<RubroId, number> = {
  construccion: 1,
  automotriz: 0.85,
  salud: 1,
  comercio: 0.6,
  gastronomia: 0.7,
  belleza: 0.6,
  profesional: 0.9,
  educacion: 0.8,
  otro: 0.5,
};

/**
 * Puntaje 0–100 (docs/PITCH_PLAN.md §1.2). Pesos iniciales: encaje 35, capacidad 25, contacto 20,
 * zona 10, manual 10. Codex propone el ajuste y se recalibra con las primeras 50 visitas.
 */
export function scoreProspect(i: ScoreInput): {
  score: number;
  priority: Priority;
  parts: ScorePart[];
} {
  const reviews = i.reviews ?? 0;

  // Encaje: un problema visible que nuestros productos resuelven.
  let encaje = 10;
  const why: string[] = [];
  if (!i.website) {
    encaje += 15;
    why.push('sin web');
  }
  if (i.rubro === 'construccion' || i.rubro === 'automotriz') {
    encaje += 10;
    why.push('cotiza a diario');
  } else if (i.rubro !== 'otro') {
    encaje += 6;
    why.push('rubro con consultas frecuentes');
  }
  encaje = Math.min(35, encaje);

  // Capacidad de pago: rubro y volumen (nº de reseñas como aproximación).
  const volume =
    reviews >= 200 ? 1 : reviews >= 80 ? 0.8 : reviews >= 25 ? 0.6 : reviews >= 5 ? 0.4 : 0.2;
  const capacidad = Math.round(25 * (0.5 * rubroCapacity[i.rubro] + 0.5 * volume));

  // Contacto: teléfono publicado y reputación que demuestra que atiende.
  // Celular (WhatsApp directo) vale más que un fijo, que obliga a llamar y preguntar por el dueño.
  let contacto = isMobilePe(i.phone) ? 12 : i.phone ? 8 : 3;
  if (i.rating !== null && i.rating >= 4) contacto += 5;
  else if (i.rating !== null) contacto += 2;
  if (reviews > 0) contacto += 3;
  contacto = Math.min(20, contacto);

  const zona =
    i.district && (targetDistricts as readonly string[]).includes(i.district)
      ? 10
      : i.district
        ? 4
        : 2;
  const manual = Math.max(-10, Math.min(10, Math.round(i.manualAdjust)));

  const parts: ScorePart[] = [
    {
      key: 'encaje',
      label: 'Encaje de producto',
      points: encaje,
      max: 35,
      why: why.join(' · ') || 'sin señal clara',
    },
    {
      key: 'capacidad',
      label: 'Capacidad de pago',
      points: capacidad,
      max: 25,
      why: `${reviews} reseñas`,
    },
    {
      key: 'contacto',
      label: 'Contactabilidad',
      points: contacto,
      max: 20,
      why: isMobilePe(i.phone)
        ? 'celular publicado'
        : i.phone
          ? 'solo teléfono fijo'
          : 'sin teléfono',
    },
    {
      key: 'zona',
      label: 'Zona',
      points: zona,
      max: 10,
      why: i.district ?? 'distrito desconocido',
    },
    {
      key: 'manual',
      label: 'Ajuste del vendedor',
      points: manual,
      max: 10,
      why: manual ? 'ajuste manual' : '—',
    },
  ];
  const score = Math.max(
    0,
    Math.min(
      100,
      parts.reduce((s, p) => s + p.points, 0),
    ),
  );
  const priority: Priority = score >= 70 ? 'A' : score >= 45 ? 'B' : 'C';
  return { score, priority, parts };
}

/** Coordenadas desde un enlace de Google Maps (`!3d-12.2!4d-76.9` o `@-12.2,-76.9`). */
export function coordsFromMapsUrl(
  url: string | null | undefined,
): { lat: number; lng: number } | null {
  if (!url) return null;
  const m = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

interface Stop {
  id: number;
  lat: number | null;
  lng: number | null;
}

const dist = (a: Stop, b: Stop) =>
  Math.hypot(
    (a.lat ?? 0) - (b.lat ?? 0),
    ((a.lng ?? 0) - (b.lng ?? 0)) * Math.cos(((a.lat ?? 0) * Math.PI) / 180),
  );

/** Orden de visita por vecino más cercano. Las paradas sin coordenadas van al final, en su orden. */
export function orderRoute<T extends Stop>(stops: T[]): T[] {
  const located = stops.filter((s) => s.lat !== null && s.lng !== null);
  const rest = stops.filter((s) => s.lat === null || s.lng === null);
  if (located.length < 3) return [...located, ...rest];
  // Empieza por el extremo (el punto más lejano del centro) para no zigzaguear.
  const cLat = located.reduce((s, p) => s + p.lat!, 0) / located.length;
  const cLng = located.reduce((s, p) => s + p.lng!, 0) / located.length;
  const center = { id: 0, lat: cLat, lng: cLng };
  const pending = [...located];
  pending.sort((a, b) => dist(b, center) - dist(a, center));
  const out: T[] = [pending.shift()!];
  while (pending.length) {
    const last = out[out.length - 1]!;
    let best = 0;
    for (let k = 1; k < pending.length; k += 1)
      if (dist(last, pending[k]!) < dist(last, pending[best]!)) best = k;
    out.push(pending.splice(best, 1)[0]!);
  }
  return [...out, ...rest];
}

/**
 * Enlaces de Google Maps con las paradas (gratis, sin API). El origen es la ubicación actual del
 * celular; cada enlace admite destino + 9 paradas intermedias, así que se parte de a 10.
 */
export function mapsRouteLinks(
  stops: { name: string; address: string | null; lat: number | null; lng: number | null }[],
): string[] {
  const point = (s: (typeof stops)[number]) =>
    s.lat !== null && s.lng !== null ? `${s.lat},${s.lng}` : `${s.name}, ${s.address ?? 'Lima'}`;
  const links: string[] = [];
  for (let start = 0; start < stops.length; start += 10) {
    const leg = stops.slice(start, start + 10);
    const params = new URLSearchParams({
      api: '1',
      destination: point(leg[leg.length - 1]!),
      travelmode: 'driving',
    });
    const mid = leg.slice(0, -1);
    if (mid.length) params.set('waypoints', mid.map(point).join('|'));
    links.push(`https://www.google.com/maps/dir/?${params.toString()}`);
  }
  return links;
}
