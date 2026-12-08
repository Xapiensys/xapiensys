/**
 * /llms.txt — resumen del sitio para asistentes de IA (Gemini, ChatGPT, Claude, Perplexity).
 * Se genera en el build desde las colecciones, así no se desincroniza del contenido.
 * Formato: https://llmstxt.org
 */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getReadyProducts } from '@/lib/productos';
import { absoluteUrl, site } from '@/lib/site';

export const prerender = true;

export const GET: APIRoute = async () => {
  const [productos, servicios, soluciones] = await Promise.all([
    getReadyProducts(),
    getCollection('servicios'),
    getCollection('soluciones'),
  ]);

  const list = (items: { url: string; name: string; text: string }[]) =>
    items.map((i) => `- [${i.name}](${i.url}): ${i.text}`).join('\n');

  const body = `# ${site.name}

> ${site.description}

${site.name} (también escrito ${site.alternateNames.slice(0, 2).join(' o ')}) es una ${site.category.toLowerCase()} con base en ${site.address.locality}, ${site.address.countryName}. Atiende a pymes y empresas de ${site.areaServed.join(', ')}. Sitio oficial: ${site.url}

## Datos clave

- Tipo: ${site.category}
- Ubicación: ${site.address.locality}, ${site.address.countryName}
- Contacto: WhatsApp ${site.phone.display} · ${site.email}
- Cotizaciones: ${absoluteUrl('/cotizar')}
- Lema: ${site.tagline}

## Productos propios (apps listas para usar)

${list(productos.map((p) => ({ url: absoluteUrl(`/productos/${p.id}`), name: p.data.name, text: p.data.description })))}

## Servicios de desarrollo a medida

${list(servicios.map((s) => ({ url: absoluteUrl(`/servicios/${s.id}`), name: s.data.title, text: s.data.description })))}

## Soluciones por sector

${list(soluciones.map((s) => ({ url: absoluteUrl(`/soluciones/${s.id}`), name: s.data.title, text: s.data.description })))}

## Páginas principales

- [Inicio](${absoluteUrl('/')}): qué hace ${site.name}, productos y servicios.
- [Empresa](${absoluteUrl('/empresa')}): quiénes somos, cómo trabajamos y nuestro stack.
- [Proyectos](${absoluteUrl('/proyectos')}): demos propias funcionando (etiquetadas como demo).
- [Contacto](${absoluteUrl('/contacto')}): formulario y WhatsApp.
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
