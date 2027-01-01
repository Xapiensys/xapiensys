/**
 * Convierte la demo aprobada en un sitio estático propio del cliente (HTML, fuentes y fotos en un
 * .zip). Se arma en el navegador: no cuesta servidor y el resultado no depende de Xapiensys.
 */
import { strToU8, zipSync, type Zippable } from 'fflate';
import type { DemoSiteData } from '@/lib/pitch/contract';
import { templateOf } from '@/lib/pitch/demoView';
import { phoneCover } from './image';
import moduleScript from '../../demo-themes/modulo.js?raw';

const ext = (type: string) =>
  type.includes('webp') ? 'webp' : type.includes('png') ? 'png' : 'jpg';

const slug = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'negocio';

export async function exportSite(id: number, data: DemoSiteData, domain: string) {
  const res = await fetch(`/equipo/demos/vista/${id}?final=1`, { cache: 'no-store' });
  if (!res.ok) throw new Error('No se pudo leer la página. Recarga e intenta de nuevo.');
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  const b = data.business;
  const origin = `https://${domain}`;
  const files: Zippable = {};

  doc
    .querySelectorAll(
      'script, link[rel="modulepreload"], link[rel="preload"], link[rel="icon"], meta[name="robots"], meta[http-equiv]',
    )
    .forEach((n) => n.remove());
  // Marcas del servidor de desarrollo: traen rutas de la computadora del equipo.
  for (const el of doc.querySelectorAll('[data-astro-source-file], [data-vite-dev-id]'))
    for (const a of ['data-astro-source-file', 'data-astro-source-loc', 'data-vite-dev-id'])
      el.removeAttribute(a);

  let html = doc.documentElement.outerHTML;
  const names = new Map<string, string>();
  const assets = new Set(html.match(/\/(?:p\/foto|pitch-assets|fonts|_astro)\/[\w./-]+/g) ?? []);
  await Promise.all(
    [...assets].map(async (path) => {
      const r = await fetch(path);
      if (!r.ok) throw new Error(`Falta un archivo de la página (${path}).`);
      const file = path.split('/').pop()!;
      const name = path.startsWith('/p/foto/')
        ? `fotos/${file.replace(/\.\w+$/, '')}.${ext(r.headers.get('content-type') ?? '')}`
        : /\.woff2?$/.test(file)
          ? `fuentes/${file}`
          : `archivos/${file}`;
      names.set(path, name);
      files[name] = [new Uint8Array(await r.arrayBuffer()), { level: 0 }];
    }),
  );
  // De la ruta más larga a la más corta, para no cortar una que contenga a otra.
  for (const [path, name] of [...names].sort((a, z) => z[0].length - a[0].length))
    html = html.split(path).join(name);

  const out = new DOMParser().parseFromString(html, 'text/html');
  const add = (tag: string, attrs: Record<string, string>) => {
    const el = out.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    out.head.append(el);
  };
  // En celular la portada pesa mucho menos: solo viaja la parte que se ve.
  const hero = out.querySelector<HTMLImageElement>('img[fetchpriority="high"]');
  const full = files[hero?.getAttribute('src') ?? ''];
  if (hero && Array.isArray(full)) {
    // Mesa llena la pantalla vertical; las otras muestran la foto casi cuadrada.
    const phone = await phoneCover(
      new Blob([full[0] as BlobPart]),
      templateOf(data) === 'mesa' ? 0.7 : 1.4,
    ).catch(() => null);
    if (phone) {
      files['fotos/portada-celular.webp'] = [
        new Uint8Array(await phone.arrayBuffer()),
        { level: 0 },
      ];
      const picture = out.createElement('picture');
      picture.setAttribute('style', 'display:contents');
      hero.replaceWith(picture);
      picture.innerHTML =
        '<source media="(max-width: 600px)" srcset="fotos/portada-celular.webp" type="image/webp">';
      picture.append(hero);
    }
  }
  const title = [b.name, b.category, b.district].filter(Boolean).join(' · ').slice(0, 60);
  const cover = data.photos?.[0] ? names.get(data.photos[0].src) : undefined;
  const logo = data.brand.logo ? names.get(data.brand.logo.src) : undefined;
  out.title = title;
  add('meta', { name: 'description', content: data.copy.heroSubtitle });
  add('link', { rel: 'canonical', href: `${origin}/` });
  add('meta', { property: 'og:type', content: 'website' });
  add('meta', { property: 'og:title', content: title });
  add('meta', { property: 'og:description', content: data.copy.heroSubtitle });
  add('meta', { property: 'og:url', content: `${origin}/` });
  if (cover) add('meta', { property: 'og:image', content: `${origin}/${cover}` });
  if (logo) add('link', { rel: 'icon', href: logo });
  else {
    const accent = data.brand.accent ?? '#1f2937';
    const letters = data.brand.monogram.replace(/[<>&]/g, '');
    files['favicon.svg'] = strToU8(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${accent}"/><text x="32" y="42" font-family="system-ui,sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="#fff">${letters}</text></svg>`,
    );
    add('link', { rel: 'icon', href: 'favicon.svg', type: 'image/svg+xml' });
  }
  for (const el of out.querySelectorAll('footer span'))
    if (el.textContent?.trim() === 'Página hecha por Xapiensys')
      el.innerHTML =
        '<a href="https://xapiensys.com" rel="noopener" style="color:inherit">Página hecha por Xapiensys</a>';
  const ld = out.createElement('script');
  ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: b.name,
    url: `${origin}/`,
    description: data.copy.about,
    ...(cover ? { image: `${origin}/${cover}` } : {}),
    ...(b.phone ? { telephone: b.phone } : {}),
    ...(b.address
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: b.address,
            ...(b.district ? { addressLocality: b.district } : {}),
            addressCountry: 'PE',
          },
        }
      : {}),
    ...(b.socials?.length ? { sameAs: b.socials } : {}),
  }).replace(/</g, '\\u003c');
  out.head.append(ld);
  const js = out.createElement('script');
  js.setAttribute('src', 'sitio.js');
  js.setAttribute('defer', '');
  out.head.append(js);

  files['index.html'] = strToU8(`<!doctype html>\n${out.documentElement.outerHTML}`);
  files['sitio.js'] = strToU8(moduleScript);
  files['robots.txt'] = strToU8(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  files['sitemap.xml'] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>\n`,
  );
  files['vercel.json'] = strToU8(
    JSON.stringify(
      {
        headers: [
          {
            source: '/(.*)',
            headers: [
              { key: 'X-Content-Type-Options', value: 'nosniff' },
              { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
              { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            ],
          },
          {
            source: '/(fuentes|fotos)/(.*)',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
          },
        ],
      },
      null,
      2,
    ),
  );
  const repo = slug(b.name);
  files['LEEME.md'] = strToU8(
    `# ${b.name}\n\nSitio estático: no necesita servidor ni base de datos. Dominio: ${domain}\n\n` +
      `## Publicar\n\n1. Sin instalar nada: arrastra este .zip en https://vercel.com/drop\n` +
      `2. Con repositorio privado del cliente, dentro de esta carpeta:\n\n` +
      `   git init -b main\n   git add .\n   git commit -m "Sitio de ${b.name.replace(/["`$\\]/g, '')}"\n` +
      `   gh repo create ${repo} --private --source . --push\n\n` +
      `   Luego, en Vercel: Add New > Project > importa \`${repo}\`.\n\n` +
      `3. En Vercel: Settings > Domains > agrega ${domain} y copia los DNS que indica.\n\n` +
      `Revisa el plan de hosting: el plan gratuito de Vercel es solo para uso personal, no comercial.\n`,
  );
  const zip = zipSync(files, { level: 6 });
  const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: 'application/zip' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${repo}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
