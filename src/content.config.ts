import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const seo = {
  seoTitle: z.string().max(60),
  description: z.string().max(155),
  /** Palabra clave principal: una por página, sin repetirse entre páginas. */
  keyword: z.string(),
};

const step = z.object({ title: z.string(), text: z.string() });

const servicios = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/servicios' }),
  schema: z.object({
    ...seo,
    title: z.string(),
    h1: z.string(),
    lede: z.string(),
    order: z.number(),
    icon: z.enum(['web', 'tienda', 'cubo', 'chatbot', 'automatizacion', 'sistema']),
    cardIndex: z.string(),
    summary: z.string(),
    problems: z.array(step).min(2),
    includes: z.array(z.string()).min(3),
    steps: z.array(step).min(3).max(4),
    priceFrom: z.number().nullable(),
    priceNote: z.string(),
    maintenance: z.string(),
    sectors: z.array(reference('soluciones')),
    demo: reference('proyectos').optional(),
  }),
});

const soluciones = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/soluciones' }),
  schema: z.object({
    ...seo,
    title: z.string(),
    h1: z.string(),
    lede: z.string(),
    order: z.number(),
    cardIndex: z.string(),
    summary: z.string(),
    pains: z.array(step).min(3),
    solution: z.array(step).min(2),
    services: z.array(reference('servicios')).min(1),
    demo: reference('proyectos').optional(),
  }),
});

const proyectos = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/proyectos' }),
  // `image()` valida que el archivo exista y permite optimizarlo (AVIF/WebP) al construir.
  schema: ({ image }) =>
    z
      .object({
        ...seo,
        title: z.string(),
        type: z.enum(['demo', 'caso']),
        order: z.number(),
        sector: reference('soluciones'),
        summary: z.string(),
        problem: z.string(),
        features: z.array(z.string()).min(2),
        /** Solo métricas medidas de verdad (Lighthouse, peso, tiempo de carga). */
        metrics: z
          .array(z.object({ label: z.string(), value: z.string(), measuredAt: z.coerce.date() }))
          .default([]),
        status: z.enum(['en-construccion', 'publicada']),
        url: z.string().startsWith('/').optional(),
        services: z.array(reference('servicios')),
        /** Captura real del proyecto (ver src/assets/README.md). */
        cover: image().optional(),
        coverAlt: z.string().optional(),
        gallery: z.array(z.object({ src: image(), alt: z.string().min(5) })).default([]),
      })
      .refine((d) => !d.cover || !!d.coverAlt, {
        message: 'cover requiere coverAlt',
        path: ['coverAlt'],
      }),
});

const faq = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/faq' }),
  schema: z.object({
    question: z.string(),
    order: z.number(),
    /** Páginas donde aparece: 'home' o el id de un servicio/sector. */
    pages: z.array(z.string()).min(1),
    /** Añade al final la lista de precios del catálogo (src/lib/catalogPricing.ts): sin montos a mano. */
    priceList: z.boolean().default(false),
  }),
});

/**
 * Productos propios de Xapiensys: catálogo en /productos y una página por producto
 * (/productos/<id>) con sus descargas. Un producto `pronto` solo aparece como tarjeta
 * «Próximamente» y no tiene página.
 */
const productos = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/productos' }),
  schema: ({ image }) =>
    z
      .object({
        name: z.string(),
        order: z.number(),
        status: z.enum(['disponible', 'beta', 'pronto']),
        /** Grupo del catálogo (ver `productCategories` en lib/productos.ts). */
        category: z.enum(['negocio', 'personal', 'empresa']).optional(),
        /** Para quién es, en una línea (tarjeta del catálogo). */
        audience: z.string().optional(),
        /** Qué resuelve, en una o dos frases (tarjeta del catálogo). */
        short: z.string().max(160),
        /** Precio de acceso en soles (pago único). Sin él, la tarjeta no ofrece comprar. */
        price: z.number().positive().multipleOf(0.01).optional(),
        /**
         * Prueba gratis dentro de la propia app: se entra con una cuenta, sin clave VIP, y se paga
         * ahí mismo. Con esto la ficha enlaza directo y no pide clave.
         */
        trial: z
          .object({
            days: z.number().int().positive(),
            url: z.url(),
            /**
             * Precio de las primeras cuentas que compran. `feed` es el JSON público de la app con el
             * precio de hoy: al llenarse el cupo, la ficha pasa sola al precio normal (`price`).
             */
            founder: z
              .object({
                price: z.number().positive().multipleOf(0.01),
                seats: z.number().int().positive(),
                feed: z.url(),
              })
              .optional(),
          })
          .optional(),
        seoTitle: z.string().max(60).optional(),
        description: z.string().max(155).optional(),
        /** Titular corto del producto (h2 de su ficha). */
        tagline: z.string().optional(),
        taglineAccent: z.string().optional(),
        summary: z.string().optional(),
        features: z.array(z.string()).default([]),
        logo: image().optional(),
        cover: image().optional(),
        coverAlt: z.string().min(5).optional(),
        /** Versión publicada: respaldo si `versionFeed` no responde. */
        version: z
          .string()
          .regex(/^\d+(\.\d+){1,3}$/)
          .optional(),
        /** JSON público con `{ "version": "x.y.z" }`: la ficha muestra la versión al día sin redesplegar. */
        versionFeed: z.url().optional(),
        platforms: z
          .array(
            z.object({
              id: z.enum(['windows', 'android', 'web']),
              name: z.string(),
              /** `{version}` se reemplaza por la versión publicada. */
              detail: z.string(),
              specs: z.array(z.string()),
              cta: z.string(),
              url: z.url(),
              /** Enlace con `{version}`: se arma con la versión del feed (si el archivo existe). */
              urlTemplate: z.string().includes('{version}').optional(),
              kind: z.enum(['download', 'open']),
              /** Extra incluido en el acceso: se marca como bono. */
              bonus: z.boolean().default(false),
              helpTitle: z.string(),
              /** Pasos; `**texto**` se muestra en negrita. */
              steps: z.array(z.string()).min(1),
            }),
          )
          .default([]),
      })
      .refine(
        (p) =>
          p.status === 'pronto' ||
          (p.category &&
            p.seoTitle &&
            p.description &&
            p.tagline &&
            p.taglineAccent &&
            p.summary &&
            p.features.length >= 2 &&
            p.logo &&
            p.cover &&
            p.coverAlt &&
            p.version &&
            p.platforms.length >= 1),
        {
          message:
            'Un producto disponible o beta necesita category, seoTitle, description, ficha completa (tagline, summary, features, logo, cover, version) y al menos una plataforma.',
        },
      ),
});

/**
 * Catálogo comercial (docs/COMMERCIAL_UPDATE_2.0.md): X-Sales AI, X-Quote, X-Studio y Web Express,
 * con la misma jerarquía. Cada oferta tiene su página en /<id> y su camino a cotización.
 * Los montos NO van aquí: viven en `src/lib/catalogPricing.ts` (fuente única, en soles).
 */
const ofertas = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/ofertas' }),
  schema: ({ image }) =>
    z.object({
      ...seo,
      name: z.string(),
      order: z.number(),
      kind: z.string(),
      /** Ilustración conceptual (no es captura del producto); el `alt` lo dice. */
      visual: image(),
      visualAlt: z.string().min(10),
      icon: z.enum(['chat', 'quote', 'play', 'web']),
      h1: z.string(),
      lede: z.string(),
      short: z.string().max(170),
      audience: z.string(),
      problem: z.string(),
      benefit: z.string(),
      /** Lo que entra en el precio «desde» (las 3 primeras salen en la tarjeta). */
      includes: z.array(z.string()).min(3),
      /** Lo que se cotiza aparte: evita prometer de más. */
      excludes: z.array(z.string()).min(1),
      /** Límites del plan de entrada (Essential), dichos sin letra chica. */
      entryScope: z.string(),
      steps: z.array(z.object({ title: z.string(), text: z.string() })).length(3),
      /** Solo demos que existen y funcionan, con su etiqueta honesta. */
      demo: z
        .object({
          label: z.string(),
          title: z.string(),
          text: z.string(),
          cta: z.string(),
          /** Ruta interna, o `assistant` para abrir el asistente IA del sitio. */
          href: z.union([z.string().startsWith('/'), z.literal('assistant')]),
        })
        .optional(),
      /** Complemento del mensaje de WhatsApp («Hola Xapiensys, me interesa …»). */
      waTopic: z.string(),
    }),
});

export const collections = { servicios, soluciones, proyectos, faq, productos, ofertas };
