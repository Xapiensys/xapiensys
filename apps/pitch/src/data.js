const profiles = [
  [
    'Clínica',
    /cl[ií]nica|dent(al|ista)/,
    1500,
    'Implantes dentales',
    'Evaluación dental',
    'Control y seguimiento',
  ],
  [
    'Constructora / Contratista',
    /construc|contratista/,
    3500,
    'Remodelación de cocina',
    'Diseño de interiores',
    'Supervisión de obra',
  ],
  ['Restaurante', /restaur/, 80, 'Menú degustación', 'Eventos privados', 'Reservas para grupos'],
  [
    'Ferretería',
    /ferret/,
    120,
    'Kit de herramientas',
    'Materiales de obra',
    'Despacho a domicilio',
  ],
  [
    'Inmobiliaria / Alquileres',
    /inmobil|alquiler/,
    2500,
    'Alquiler de departamento',
    'Visitas guiadas',
    'Gestión de alquileres',
  ],
  [
    'Taller mecánico',
    /taller|mec[aá]nic/,
    180,
    'Mantenimiento preventivo',
    'Cambio de aceite',
    'Revisión de frenos',
  ],
  [
    'Comercio',
    /comercio|tienda|bodega/,
    90,
    'Pedidos a domicilio',
    'Recojo en tienda',
    'Ventas al por mayor',
  ],
  [
    'Pollería',
    /poller[ií]a|pollo a la brasa/,
    59,
    'Pollo a la brasa',
    'Papas y ensalada',
    'Recojo o delivery',
  ],
  ['General', /general/, 150, 'Asesoría', 'Consultas por videollamada', 'Visitas a domicilio'],
];
export const sectors = Object.fromEntries(
  profiles.map(([name, , , ...services]) => [name, services]),
);
export const sectorOf = (value) =>
  profiles.find(([, pattern]) => pattern.test(value.toLowerCase()))?.[0] ?? 'General';
export const samplePrice = (sector) => String(profiles.find(([name]) => name === sector)[2]);
export const defaults = {
  negocio: 'Clínica Dental Miraflores',
  dominio: 'clinicamiraflores.com',
  rubro: 'Clínica',
  distrito: 'Miraflores',
  servicio: 'Implantes dentales',
  precio: '1500',
  foto1: '',
  foto2: '',
  foto3: '',
  modo: '299',
  demo: '',
};
export const domainFor = (name) => {
  if (name === defaults.negocio) return defaults.dominio;
  const slug = name
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 63);
  return slug ? slug + '.com' : 'minegocio.com';
};
/** Una tilde o una palabra más sigue siendo el mismo negocio; otro nombre, otro cliente. */
export const sameBusiness = (a, b) => {
  const [x, y] = [a, b].map((v) => domainFor(v).slice(0, -4));
  return x.includes(y) || y.includes(x);
};
const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const money = (price) => formatter.format(Number(price));
export const photos = ['foto1', 'foto2', 'foto3'];
export function clean(data) {
  const c = { ...defaults };
  for (const k in c) {
    const value = String(data[k] ?? '').trim();
    if (value) c[k] = value.slice(0, photos.includes(k) ? 4096 : k === 'servicio' ? 60 : 80);
  }
  c.modo = c.modo === '159' ? '159' : '299';
  if (!/^\/p\/[\w-]{16,32}$/.test(c.demo)) c.demo = '';
  c.rubro = sectorOf(c.rubro);
  if (
    (!data.rubro || c.rubro === 'Restaurante' || c.rubro === 'General') &&
    sectorOf(c.negocio) === 'Pollería'
  )
    c.rubro = 'Pollería';
  if (!data.negocio?.trim() && c.rubro !== defaults.rubro)
    c.negocio = c.rubro.split(' /')[0] + ' ' + c.distrito;
  if (!data.servicio?.trim()) c.servicio = sectors[c.rubro][0];
  c.dominio =
    String(data.dominio || '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .split(/[/?#]/)[0]
      .slice(0, 80) || domainFor(c.negocio);
  c.distrito =
    data.distrito?.trim().slice(0, 60) ||
    (/san isidro/i.test(c.negocio) ? 'San Isidro' : 'Miraflores');
  const price = Number(
    String(data.precio || '')
      .replace(/^S\/\s*/i, '')
      .replace(/,/g, ''),
  );
  c.precio =
    price >= 0.01 && price <= 99999999
      ? String(Math.round(price * 100) / 100)
      : samplePrice(c.rubro);
  for (const k of photos) if (!/^https?:\/\//i.test(c[k]) || !validPhoto(c[k])) c[k] = '';
  return c;
}
export const fromUrl = () => clean(Object.fromEntries(new URLSearchParams(location.search)));
export function linkFor(config) {
  const url = new URL('/equipo/pitch', location.origin);
  Object.entries(config).forEach(([key, val]) => {
    if (val) url.searchParams.set(key, val);
  });
  return url.href;
}
export const scenes = [
  'Búsqueda en Google',
  'Tu página web',
  'Ventas por WhatsApp',
  'Cobros y cotizaciones',
  'Tu propuesta',
];
export const starts = [0, 8, 18, 32, 42];
export const art = [
  '/pitch-assets/art0.webp',
  '/pitch-assets/clinic0.webp',
  '/pitch-assets/art1.webp',
  '/pitch-assets/art2.webp',
  '/pitch-assets/art3.webp',
];
export function fallback(c, index = 0) {
  if (c.rubro === 'Pollería') return '/pitch-assets/brasa.webp';
  if (c.rubro === 'Clínica') return '/pitch-assets/clinic' + (index % 2) + '.webp';
  const group = profiles.findIndex(([name]) => name === c.rubro);
  return (
    '/pitch-assets/sector' + ((group > 0 && group < 7 ? group - 1 : 5) * 2 + (index % 2)) + '.webp'
  );
}
export const fmt = (t) => '00:' + String(Math.floor(t)).padStart(2, '0');
export const isQuote = (c) => /Constr|Ferret/.test(c.rubro);
export const isRent = (c) => c.rubro.startsWith('Inmob');

// URL.canParse is unavailable on older iPads.
function validPhoto(value) {
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

export const isFood = (c) => ['Pollería', 'Restaurante'].includes(c.rubro);
export const labelsFor = (c) =>
  isFood(c)
    ? ['Búsqueda local', 'Tu carta', 'Pedido por WhatsApp', 'Revisar el total', 'Tu propuesta']
    : scenes;
