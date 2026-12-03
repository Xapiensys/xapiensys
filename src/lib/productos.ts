import { getCollection, type CollectionEntry } from 'astro:content';

export type Product = CollectionEntry<'productos'>;
type Data = Product['data'];

/** Grupos del catálogo, en el orden en que se muestran. */
export const productCategories = [
  {
    id: 'negocio',
    label: 'Para tu negocio',
    intro: 'Apps listas para el día a día de un negocio pequeño: cobrar, ordenar y avisar.',
  },
  {
    id: 'personal',
    label: 'Para ti',
    intro: 'Herramientas personales para ordenar tu vida, tus finanzas y tu estudio.',
  },
  {
    id: 'empresa',
    label: 'Para empresas',
    intro: 'Sistemas para equipos y operaciones con más volumen.',
  },
] as const satisfies readonly { id: NonNullable<Data['category']>; label: string; intro: string }[];

export const productStatusLabel: Record<Data['status'], string> = {
  disponible: 'Disponible',
  beta: 'Beta',
  pronto: 'Próximamente',
};

const required = [
  'category',
  'seoTitle',
  'description',
  'tagline',
  'taglineAccent',
  'summary',
  'logo',
  'cover',
  'coverAlt',
  'version',
] as const;

/** Producto con ficha completa (disponible o beta): todos sus campos están presentes. */
export type ReadyProductData = Data & {
  [K in (typeof required)[number]]-?: NonNullable<Data[K]>;
};

export interface ReadyProduct {
  id: string;
  data: ReadyProductData;
}

export const isReady = (p: Product): p is Product & ReadyProduct =>
  p.data.status !== 'pronto' &&
  required.every((k) => p.data[k] !== undefined) &&
  p.data.platforms.length > 0;

/** Todos los productos, en el orden del catálogo. */
export async function getProducts(): Promise<Product[]> {
  return (await getCollection('productos')).sort((a, b) => a.data.order - b.data.order);
}

/** Productos con página propia (disponibles o en beta). */
export async function getReadyProducts(): Promise<(Product & ReadyProduct)[]> {
  return (await getProducts()).filter(isReady);
}
