/**
 * Portadas de muestra por rubro (ilustraciones propias generadas, las mismas del simulador). Solo
 * se ven mientras la demo no tiene fotos del negocio, y siempre con el rótulo «Foto de muestra».
 */
import type { ImageMetadata } from 'astro';
import belleza from '@/assets/simulador/belleza.webp';
import clinica from '@/assets/simulador/clinica.webp';
import comercio from '@/assets/simulador/comercio.webp';
import construccion from '@/assets/simulador/construccion.webp';
import educacion from '@/assets/simulador/educacion.webp';
import gimnasio from '@/assets/simulador/gimnasio.webp';
import hotel from '@/assets/simulador/hotel.webp';
import otro from '@/assets/simulador/otro.webp';
import restaurante from '@/assets/simulador/restaurante.webp';
import servicios from '@/assets/simulador/servicios.webp';
import type { DemoBusiness, DemoPhoto, RubroId } from '@/lib/pitch/contract';

const photo = (m: ImageMetadata): DemoPhoto => ({ src: m.src, w: m.width, h: m.height });
const byRubro: Record<RubroId, DemoPhoto> = {
  construccion: photo(construccion),
  automotriz: { src: '/pitch-assets/sector8.webp', w: 437, h: 290 },
  salud: photo(clinica),
  comercio: photo(comercio),
  gastronomia: photo(restaurante),
  belleza: photo(belleza),
  profesional: photo(servicios),
  educacion: photo(educacion),
  otro: photo(otro),
};

export function sampleFor(b: DemoBusiness): DemoPhoto {
  const what = `${b.category ?? ''} ${b.name}`;
  if (/gimnas|crossfit|fitness/i.test(what)) return photo(gimnasio);
  if (/hotel|hostal|hospedaje/i.test(what)) return photo(hotel);
  return byRubro[b.rubro];
}
