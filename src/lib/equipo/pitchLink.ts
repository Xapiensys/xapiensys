/** El enlace interno solo lleva datos comerciales. Nunca copiar toda la ficha o su token. */
interface PublicBusiness {
  name: string;
  rubro: string;
  category?: string | null | undefined;
  district?: string | null | undefined;
  website?: string | null | undefined;
}

const sectors: Record<string, string> = {
  construccion: 'Constructora / Contratista',
  automotriz: 'Taller mecánico',
  salud: 'Clínica',
  comercio: 'Comercio',
  gastronomia: 'Restaurante',
};

/** Demo ya preparada: el pitch abre con sus fotos, un producto real y el botón hacia su web. */
interface PitchDemo {
  data: unknown;
  token?: string;
  origin: string;
}
interface DemoBits {
  photos?: { src?: unknown }[];
  items?: { name?: unknown; price?: unknown }[];
  itemsExample?: boolean;
}

export function pitchLink(business: PublicBusiness, demo?: PitchDemo) {
  const label = [business.category, business.name].join(' ');
  const rubro = /poller[ií]a|pollo a la brasa/i.test(label)
    ? 'Pollería'
    : /ferret/i.test(label)
      ? 'Ferretería'
      : /inmobiliaria|alquileres/i.test(label)
        ? 'Inmobiliaria / Alquileres'
        : (sectors[business.rubro] ?? 'General');
  const query = new URLSearchParams({ negocio: business.name, rubro });
  if (business.district) query.set('distrito', business.district);
  if (business.website && URL.canParse(business.website)) {
    const { protocol, hostname } = new URL(business.website);
    if (['https:', 'http:'].includes(protocol) && hostname)
      query.set('dominio', hostname.replace(/^www\./i, ''));
  }
  if (demo) {
    const d = (demo.data ?? {}) as DemoBits;
    const photos = (Array.isArray(d.photos) ? d.photos : [])
      .map((p) => String(p?.src ?? ''))
      .filter((src) => src.startsWith('/p/foto/'));
    photos.slice(0, 3).forEach((src, i) => query.set(`foto${i + 1}`, demo.origin + src));
    // Los de ejemplo no se copian: el pitch mostraría como propio un precio inventado.
    const item = d.itemsExample
      ? undefined
      : d.items?.find((i) => typeof i.price === 'number' && i.price >= 0.01);
    if (item) {
      query.set('servicio', String(item.name).slice(0, 60));
      query.set('precio', String(item.price));
    }
    // También en borrador: el equipo la ve con su sesión y el dueño, solo cuando se le comparte.
    if (demo.token) query.set('demo', `/p/${demo.token}`);
  }
  return '/equipo/pitch?' + query.toString();
}
