/** Lista de OG images a generar: una por página indexable. */
import { getCollection } from 'astro:content';
import { getReadyProducts } from './productos';
import { getOffers } from './ofertas';

export interface OgPage {
  slug: string;
  title: string;
  label: string;
}

export const ogPath = (slug: string) => `/og/${slug}.png`;

export async function getOgPages(): Promise<OgPage[]> {
  const [servicios, soluciones, proyectos, productos, ofertas] = await Promise.all([
    getCollection('servicios'),
    getCollection('soluciones'),
    getCollection('proyectos'),
    getReadyProducts(),
    getOffers(),
  ]);
  return [
    ...ofertas.map((o) => ({ slug: `oferta-${o.id}`, title: o.data.h1, label: o.data.name })),
    {
      slug: 'servicios',
      title: 'Servicios de desarrollo web, IA y automatización',
      label: 'Servicios',
    },
    { slug: 'soluciones', title: 'Soluciones digitales por sector', label: 'Soluciones' },
    { slug: 'proyectos', title: 'Laboratorio de demos propias', label: 'Proyectos' },
    { slug: 'productos', title: 'Apps propias para tu negocio y para ti', label: 'Productos' },
    { slug: 'empresa', title: 'Software propio con base en Lima', label: 'Empresa' },
    { slug: 'cotizar', title: 'Cotiza con alcance y precio claros', label: 'Cotización' },
    { slug: 'simulador', title: 'Simula tu página web gratis con IA', label: 'Simulador' },
    { slug: 'contacto', title: 'Conversemos sobre tu proyecto', label: 'Contacto' },
    {
      slug: 'diagnostico',
      title: 'Diagnóstico Digital Gratuito de 15 minutos',
      label: 'Diagnóstico digital',
    },
    ...servicios.map((s) => ({ slug: `servicios-${s.id}`, title: s.data.h1, label: 'Servicio' })),
    ...soluciones.map((s) => ({
      slug: `soluciones-${s.id}`,
      title: s.data.h1,
      label: `Sector · ${s.data.title}`,
    })),
    ...proyectos.map((p) => ({
      slug: `proyectos-${p.id}`,
      title: p.data.title,
      label: p.data.type === 'demo' ? 'Demo' : 'Caso',
    })),
    ...productos.map((p) => ({
      slug: `productos-${p.id}`,
      title: `${p.data.name}: ${p.data.tagline} ${p.data.taglineAccent}`,
      label: 'Producto',
    })),
  ];
}
