/**
 * NAP (nombre, dirección, teléfono) y datos de marca: fuente única.
 * Header, Footer, Schema.org y WhatsApp leen de aquí.
 */
export const site = {
  name: 'Xapiensys',
  legalName: 'Xapiensys', // TODO(xapiensys): razón social y RUC para /privacidad y Schema.
  alternateNames: ['Xapiens', 'Xapiensis', 'Xapiensys Perú', 'xapiensys.com'],
  url: 'https://xapiensys.com',
  tagline: 'Software, automatización y contenido que impulsan tu negocio.',
  /** Categoría con la que queremos que buscadores e IA nos describan. */
  category: 'Agencia B2B de software, automatización y producción creativa',
  description:
    'Xapiensys es una agencia peruana de software, automatización y producción creativa con base en Lima. Ofrece X-Sales AI (asistente comercial con IA), X-Quote (sistema de cotizaciones), X-Studio (creatividades y videos) y Web Express (landing pages), además de desarrollo a medida y apps propias.',
  // TODO(xapiensys): reemplazar por el correo de dominio (ej. contacto@xapiensys.com) cuando exista.
  email: 'xapiensys@gmail.com',
  phone: {
    display: '+51 914 300 593',
    e164: '+51914300593',
    schema: '+51-914-300-593',
    whatsapp: '51914300593',
  },
  address: {
    locality: 'Lima',
    region: 'Lima',
    country: 'PE',
    countryName: 'Perú',
  },
  areaServed: ['Lima', 'Perú', 'Latinoamérica'],
  // Sin montos públicos: cada proyecto se cotiza a medida.
  priceRange: 'A cotizar',
  knowsAbout: [
    'Desarrollo de software',
    'Ingeniería de software',
    'Sistemas de información empresariales',
    'Integración de sistemas',
    'Inteligencia artificial aplicada a negocios',
    'Desarrollo de aplicaciones',
    'Software para pequeños negocios',
    'Desarrollo web',
    'Chatbots con inteligencia artificial',
    'Automatización de procesos',
    'Sistemas a medida',
    'SEO técnico',
  ],
  socials: [
    { name: 'Instagram', url: 'https://www.instagram.com/xapiensysdevs/' },
    { name: 'YouTube', url: 'https://www.youtube.com/@Xapiensysdev' },
    { name: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61574070666802' },
    { name: 'TikTok', url: 'https://www.tiktok.com/@xapiensys.dev' },
    { name: 'GitHub', url: 'https://github.com/Xapiensys-com' },
    { name: 'GitHub (organización)', url: 'https://github.com/Xapiensys' },
  ],
  googleSiteVerification: 'p3S19uGZlClLbqNKLQYBV9NlXXAMnWxUeEkdXt46b7k',
  locale: 'es-PE',
  ogLocale: 'es_PE',
} as const;

export const absoluteUrl = (path: string): string => new URL(path, site.url).toString();

export type NavItem = { label: string; href: string };

/**
 * Commercial First (docs/ESTRATEGIA.md): el menú vende el catálogo. Apps propias, servicios a
 * medida, sectores y proyectos siguen en el sitio (pie de página y portada, más abajo).
 */
export const mainNav: NavItem[] = [
  { label: 'X-Sales AI', href: '/x-sales' },
  { label: 'X-Quote', href: '/x-quote' },
  { label: 'X-Studio', href: '/x-studio' },
  { label: 'Web Express', href: '/web-express' },
  { label: 'Apps', href: '/productos' },
  { label: 'Empresa', href: '/empresa' },
];
