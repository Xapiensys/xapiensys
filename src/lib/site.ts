/**
 * NAP (nombre, dirección, teléfono) y datos de marca: fuente única.
 * Header, Footer, Schema.org y WhatsApp leen de aquí.
 */
export const site = {
  name: 'Xapiensys',
  legalName: 'Xapiensys', // TODO(xapiensys): razón social y RUC para /privacidad y Schema.
  alternateNames: ['Xapiens', 'Xapiensis', 'Xapiensys Perú', 'xapiensys.com'],
  /** alternateName del bloque WebSite: sin el dominio, para que Google muestre "Xapiensys" como nombre del sitio. */
  websiteAlternateNames: ['Xapiensys Perú'],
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
  // Rango inicial publicado para las ofertas de Perú; el precio final depende del alcance.
  priceRange: 'Desde S/79',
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

export type NavLink = { label: string; href: string; note?: string };
export type NavItem = NavLink & { children?: NavLink[] };

/**
 * Commercial Update 2.0 (brief en docs/AI_HANDOFF.md): Soluciones agrupa las cuatro ofertas;
 * después Simulador, Demos, Apps y Empresa. El CTA «Cotizar proyecto» va aparte en la cabecera.
 */
export const mainNav: NavItem[] = [
  {
    label: 'Soluciones',
    href: '/#soluciones',
    children: [
      { label: 'X-Sales AI', href: '/x-sales', note: 'Asistente comercial con IA' },
      { label: 'X-Quote', href: '/x-quote', note: 'Sistema de cotizaciones' },
      { label: 'X-Studio', href: '/x-studio', note: 'Producción creativa' },
      { label: 'Web Express', href: '/web-express', note: 'Landing comercial' },
    ],
  },
  { label: 'Simulador', href: '/simulador' },
  { label: 'Demos', href: '/proyectos' },
  { label: 'Apps', href: '/productos' },
  { label: 'Empresa', href: '/empresa' },
];
