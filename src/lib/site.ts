/**
 * NAP (nombre, dirección, teléfono) y datos de marca: fuente única.
 * Header, Footer, Schema.org y WhatsApp leen de aquí.
 */
export const site = {
  name: 'Xapiensys',
  legalName: 'Xapiensys', // TODO(xapiensys): razón social y RUC para /privacidad y Schema.
  alternateNames: ['Xapiens', 'Xapiensis', 'Xapiensys Perú'],
  url: 'https://xapiensys.com',
  tagline: 'Apps propias y software a medida: sistemas, webs, IA y automatización.',
  description:
    'Xapiensys es una marca peruana de software: crea apps propias listas para usar y desarrolla sistemas, páginas web, chatbots con IA y automatizaciones a medida para empresas de Perú y Latinoamérica.',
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
  ],
  googleSiteVerification: 'p3S19uGZlClLbqNKLQYBV9NlXXAMnWxUeEkdXt46b7k',
  locale: 'es-PE',
  ogLocale: 'es_PE',
} as const;

export const absoluteUrl = (path: string): string => new URL(path, site.url).toString();

export type NavItem = { label: string; href: string };

/** Productos primero: Xapiensys es una marca de software; el desarrollo a medida va después. */
export const mainNav: NavItem[] = [
  { label: 'Productos', href: '/productos' },
  { label: 'Servicios', href: '/servicios' },
  { label: 'Soluciones', href: '/soluciones' },
  { label: 'Proyectos', href: '/proyectos' },
  { label: 'Empresa', href: '/empresa' },
];
