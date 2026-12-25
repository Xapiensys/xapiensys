/**
 * CONTRATO de F11 (docs/PITCH_PLAN.md §4.3). Lo comparten Claude (FORJA, reproductor, ADMIN) y
 * Codex (temas de web en src/components/demo-themes/ y guiones en src/content/pitch-scenes/).
 * Cambiarlo exige un PR revisado por ambos. Sin dependencias de servidor: se usa en el cliente.
 */
import { z } from 'zod';

/** Familias de rubro. Cada una tiene un tema de web (src/components/demo-themes/registry.ts). */
export const rubroIds = [
  'construccion',
  'automotriz',
  'salud',
  'comercio',
  'gastronomia',
  'belleza',
  'profesional',
  'educacion',
  'otro',
] as const;
export type RubroId = (typeof rubroIds)[number];

export const rubroLabels: Record<RubroId, string> = {
  construccion: 'Ferretería y construcción',
  automotriz: 'Taller mecánico y automotriz',
  salud: 'Clínica, consultorio y salud',
  comercio: 'Comercio local',
  gastronomia: 'Restaurante y cafetería',
  belleza: 'Belleza y spa',
  profesional: 'Estudio profesional',
  educacion: 'Academia y educación',
  otro: 'Otro rubro',
};

/** Paletas de las demos: valores en tokens.css (`--demo-<id>-*`). Nada de colores sueltos. */
export const paletteIds = ['acero', 'motor', 'clinico', 'mercado', 'noche'] as const;
export type PaletteId = (typeof paletteIds)[number];

export const paletteLabels: Record<PaletteId, string> = {
  acero: 'Acero y naranja',
  motor: 'Grafito y rojo',
  clinico: 'Blanco clínico',
  mercado: 'Mercado cálido',
  noche: 'Ejecutivo oscuro',
};

/**
 * Plantillas de web (src/components/demo-themes/registry.ts). `clasica` es la original por código;
 * las otras tres se construyen alrededor de las fotos del negocio.
 */
export const templateIds = ['mesa', 'calma', 'fuerza', 'clasica'] as const;
export type TemplateId = (typeof templateIds)[number];
export const templateLabels: Record<TemplateId, string> = {
  mesa: 'Mesa',
  calma: 'Calma',
  fuerza: 'Fuerza',
  clasica: 'Clásica',
};
export const templateHints: Record<TemplateId, string> = {
  mesa: 'Foto a pantalla completa y carta con pedido. Restaurantes, bodegas y tiendas.',
  calma: 'Clara y con aire, la reserva a la vista. Salud, belleza, estudios y academias.',
  fuerza: 'Oscura, titular enorme y cotizador. Ferreterías, talleres y constructoras.',
  clasica: 'Ilustrada por código. Cuando todavía no hay ninguna foto.',
};

/** Lo que el dueño puede usar dentro de su demo: termina en un WhatsApp ya escrito. */
export const moduleIds = ['pedido', 'reserva', 'cotiza'] as const;
export type ModuleId = (typeof moduleIds)[number];
export const moduleLabels: Record<ModuleId, string> = {
  pedido: 'Pedido con carrito',
  reserva: 'Reserva de cita',
  cotiza: 'Solicitud de cotización',
};

export const templateForRubro: Record<RubroId, TemplateId> = {
  construccion: 'fuerza',
  automotriz: 'fuerza',
  salud: 'calma',
  comercio: 'mesa',
  gastronomia: 'mesa',
  belleza: 'calma',
  profesional: 'calma',
  educacion: 'calma',
  otro: 'calma',
};
export const moduleForRubro: Record<RubroId, ModuleId> = {
  construccion: 'cotiza',
  automotriz: 'reserva',
  salud: 'reserva',
  comercio: 'pedido',
  gastronomia: 'pedido',
  belleza: 'reserva',
  profesional: 'reserva',
  educacion: 'reserva',
  otro: 'cotiza',
};

const t = (max: number) => z.string().trim().min(1).max(max);

/** Solo imágenes servidas por nosotros: nunca se enlaza la foto de otro servidor. */
export const localImage = z.string().regex(/^\/(p\/foto|pitch-assets)\/[\w.-]{1,80}$/);

export const photoSchema = z.object({
  src: localImage,
  w: z.number().int().min(1).max(12000),
  h: z.number().int().min(1).max(12000),
});
export type DemoPhoto = z.infer<typeof photoSchema>;
export const MAX_PHOTOS = 12;

/** Plato, producto o servicio. Sin precio se muestra «Consultar»: no se inventa. */
export const itemSchema = z.object({
  name: t(60),
  desc: z.string().trim().max(120).optional(),
  price: z.number().min(0).max(99999).optional(),
  photo: localImage.optional(),
});
export type DemoItem = z.infer<typeof itemSchema>;
export const MAX_ITEMS = 24;

export const businessSchema = z.object({
  name: t(80),
  rubro: z.enum(rubroIds),
  /** Categoría tal como aparece en Google Maps («Ferretería», «Taller de reparación…»). */
  category: t(80).optional(),
  district: t(60).optional(),
  address: t(160).optional(),
  /** E.164 (+51…) cuando se conoce. */
  phone: t(32).optional(),
  hours: z.array(t(60)).max(7).optional(),
  /** Datos públicos medidos en Maps. Si no se conocen, se omiten: nunca se inventan. */
  rating: z.number().min(0).max(5).optional(),
  reviews: z.number().int().min(0).optional(),
  mapsUrl: z.url().max(600).optional(),
  website: z.url().max(300).optional(),
  /** Perfiles públicos del negocio (Facebook, Instagram, TikTok). */
  socials: z.array(z.url().max(300)).max(4).optional(),
});
export type DemoBusiness = z.infer<typeof businessSchema>;

export const copySchema = z.object({
  tagline: t(60),
  heroTitle: t(80),
  heroSubtitle: t(170),
  ctaLabel: t(28),
  services: z
    .array(z.object({ title: t(40), text: t(130) }))
    .min(3)
    .max(6),
  highlights: z.array(t(40)).length(3),
  about: t(260),
  steps: z.array(z.object({ title: t(30), text: t(120) })).length(3),
  faq: z
    .array(z.object({ q: t(90), a: t(220) }))
    .min(2)
    .max(4),
  ctaBand: t(100),
});
export type DemoCopy = z.infer<typeof copySchema>;

/** Escena 4 del pitch y widget de la demo: conversación guionada de X-Sales. */
export const salesSceneSchema = z.object({
  /** Hora que se muestra en el celular («23:40»): el punto es que responde fuera de horario. */
  time: z.string().regex(/^\d{2}:\d{2}$/),
  customer: t(30),
  messages: z
    .array(z.object({ from: z.enum(['cliente', 'bot']), text: t(260) }))
    .min(4)
    .max(8),
  /** Lo que queda registrado como prospecto al final («Cotización de 40 bolsas de cemento»). */
  leadSummary: t(90),
});

/** Escena 5: cotización de X-Quote. Precios de EJEMPLO: la escena lo dice siempre. */
export const quoteSceneSchema = z.object({
  client: t(60),
  lines: z
    .array(
      z.object({
        item: t(60),
        qty: z.number().positive().max(9999),
        unitPrice: z.number().min(0).max(99999),
      }),
    )
    .min(2)
    .max(6),
  note: t(140),
});

/** Escena 6: piezas de X-Studio. */
export const studioSceneSchema = z.object({
  pieces: z
    .array(
      z.object({
        format: z.enum(['post', 'historia', 'reel']),
        kicker: t(30),
        headline: t(60),
        caption: t(160),
      }),
    )
    .length(3),
});

export const demoSiteSchema = z.object({
  version: z.literal(1),
  business: businessSchema,
  brand: z.object({
    palette: z.enum(paletteIds),
    /** Iniciales para el monograma (no hay logo real: no usamos imágenes de terceros). */
    monogram: z.string().trim().min(1).max(3),
    /** Color de la marca (#rrggbb) que reemplaza el acento de la paleta. */
    accent: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    logo: photoSchema.optional(),
  }),
  /** Preparador (F12). Opcionales: las demos guardadas antes siguen siendo válidas. */
  template: z.enum(templateIds).optional(),
  module: z.enum(moduleIds).optional(),
  /** La primera es la portada. Vacío = fotos de muestra del rubro, rotuladas. */
  photos: z.array(photoSchema).max(MAX_PHOTOS).optional(),
  items: z.array(itemSchema).max(MAX_ITEMS).optional(),
  /** `true` mientras los productos y precios sean de ejemplo: así se rotula y no se publica. */
  itemsExample: z.boolean().optional(),
  copy: copySchema,
  apps: z.object({
    sales: salesSceneSchema,
    quote: quoteSceneSchema,
    studio: studioSceneSchema,
  }),
  /** De dónde salieron los textos, para la revisión en ADMIN. */
  source: z.enum(['plantilla', 'ia']),
});
export type DemoSiteData = z.infer<typeof demoSiteSchema>;

/** Props que recibe cualquier tema de web (src/components/demo-themes/). */
export interface ThemeProps {
  data: DemoSiteData;
  /** `pagina`: enlace privado /p/[token] · `pitch`: dentro del marco de laptop del reproductor. */
  mode: 'pagina' | 'pitch';
  /** Destino del botón principal (WhatsApp del negocio en `pagina`, ancla en `pitch`). */
  ctaHref: string;
}

/** Escenas del reproductor (docs/PITCH_PLAN.md §1.4), en orden. */
export const sceneIds = [
  'apertura',
  'hoy',
  'web',
  'x-sales',
  'x-quote',
  'x-studio',
  'sistema',
  'cierre',
] as const;
export type SceneId = (typeof sceneIds)[number];

export const pitchModes = ['express', 'completo', 'libre'] as const;
export type PitchMode = (typeof pitchModes)[number];

/** Segundos por escena en cada modo automático; 0 = la escena se salta en ese modo. */
export const sceneDurations: Record<'express' | 'completo', Record<SceneId, number>> = {
  express: {
    apertura: 5,
    hoy: 0,
    web: 20,
    'x-sales': 25,
    'x-quote': 20,
    'x-studio': 10,
    sistema: 0,
    cierre: 10,
  },
  completo: {
    apertura: 10,
    hoy: 30,
    web: 60,
    'x-sales': 60,
    'x-quote': 45,
    'x-studio': 30,
    sistema: 30,
    cierre: 30,
  },
};

/** Días que vive el enlace privado que se le deja al cliente (decisión de Jefferson, 2026-12-14). */
export const DEMO_LINK_DAYS = 5;
