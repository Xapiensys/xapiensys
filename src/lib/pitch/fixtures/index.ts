/**
 * Negocios FICTICIOS para desarrollar y probar temas y escenas sin base de datos
 * (docs/PITCH_PLAN.md §4.3). No corresponden a ningún negocio real.
 */
import { templateDemo } from '../../equipo/templates';
import { demoSiteSchema, type DemoSiteData } from '../contract';

const build = (d: DemoSiteData) => demoSiteSchema.parse(d);

export const fixtures: Record<
  'ferreteria' | 'taller' | 'clinica' | 'bodega' | 'restaurante' | 'academia',
  DemoSiteData
> = {
  ferreteria: build(
    templateDemo({
      name: 'Ferretería El Sol',
      rubro: 'construccion',
      category: 'Ferretería',
      district: 'Villa El Salvador',
      address: 'Av. Ejemplo 123, Villa El Salvador',
      phone: '+51900000001',
      hours: ['Lun–Sáb 8:00–19:00', 'Dom 8:00–13:00'],
      rating: 4.6,
      reviews: 312,
    }),
  ),
  taller: build(
    templateDemo({
      name: 'Taller Mecánico Rueda Firme',
      rubro: 'automotriz',
      category: 'Taller de reparación de automóviles',
      district: 'San Juan de Miraflores',
      phone: '+51900000002',
      rating: 4.3,
      reviews: 87,
    }),
  ),
  clinica: build(
    templateDemo({
      name: 'Policlínico Vida Sana',
      rubro: 'salud',
      category: 'Policlínico',
      district: 'Villa El Salvador',
      address: 'Jr. Muestra 456, Villa El Salvador',
      hours: ['Lun–Sáb 8:00–20:00'],
      rating: 4.8,
      reviews: 141,
    }),
  ),
  bodega: build(
    templateDemo({
      name: 'Minimarket Don Pepe',
      rubro: 'comercio',
      category: 'Minimarket',
      district: 'San Juan de Miraflores',
      address: 'Av. Prueba 789, San Juan de Miraflores',
      phone: '+51900000004',
      rating: 4.4,
      reviews: 58,
    }),
  ),
  restaurante: build(
    templateDemo({
      name: 'Cevichería La Ola',
      rubro: 'gastronomia',
      category: 'Restaurante de mariscos',
      district: 'Villa El Salvador',
      phone: '+51900000005',
      hours: ['Lun–Dom 11:00–17:00'],
      rating: 4.7,
      reviews: 203,
    }),
  ),
  academia: build(
    templateDemo({
      name: 'Academia Preuniversitaria Ingenio',
      rubro: 'educacion',
      category: 'Academia preuniversitaria',
      district: 'San Juan de Miraflores',
      phone: '+51900000006',
      rating: 4.5,
      reviews: 64,
    }),
  ),
};
