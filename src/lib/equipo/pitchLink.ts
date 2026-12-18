/** El enlace interno solo lleva datos comerciales. Nunca copiar toda la ficha o su token. */
interface PublicBusiness {
  name: string;
  rubro: string;
  category?: string | null;
  district?: string | null;
  website?: string | null;
}

const sectors: Record<string, string> = {
  construccion: 'Constructora / Contratista',
  automotriz: 'Taller mecánico',
  salud: 'Clínica',
  comercio: 'Comercio',
  gastronomia: 'Restaurante',
};
export function pitchLink(business: PublicBusiness) {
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
  return '/equipo/pitch?' + query.toString();
}
