#!/usr/bin/env node
/**
 * Captura local de negocios desde la web pública de Google Maps (sin API key ni Google Cloud).
 * Corre en TU laptop, con un Chromium visible, a ritmo humano. Genera JSON + CSV en capturas/
 * que se suben en /equipo/admin → «Importar captura».
 *
 *   npm run maps -- "ferreterías en Villa El Salvador"
 *   npm run maps -- "talleres mecánicos en San Juan de Miraflores" --max 30
 *
 * Opciones: --max N (por defecto 40, tope 60) · --rapido (pausas 1.5–3 s; úsalo poco).
 * Ver scripts/maps/README.md: límites, avisos y qué hacer si Google muestra un captcha.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => args.indexOf(`--${name}`);
const query = args
  .filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--max')
  .join(' ')
  .trim();
const maxIdx = flag('max');
const max = Math.min(60, Math.max(1, Number(maxIdx >= 0 ? args[maxIdx + 1] : 40) || 40));
const fast = flag('rapido') >= 0;

if (!query) {
  console.error('Uso: npm run maps -- "ferreterías en Villa El Salvador" [--max 40]');
  process.exit(1);
}

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error(
    'Falta Playwright. Instálalo una vez (no se guarda en package.json):\n  npm i --no-save playwright\n  npx playwright install chromium',
  );
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pause = () => sleep(fast ? 1500 + Math.random() * 1500 : 2500 + Math.random() * 3500);
const blocked = (page) => /\/sorry\/|consent\.google/.test(page.url());

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext({
  locale: 'es-PE',
  viewport: { width: 1280, height: 860 },
});
const page = await context.newPage();

/** Cierra el aviso de cookies si aparece (texto varía por región). */
async function acceptConsent() {
  const btn = page
    .locator('button:has-text("Aceptar todo"), button:has-text("Accept all")')
    .first();
  if (await btn.isVisible().catch(() => false)) {
    await btn.click();
    await sleep(1500);
  }
}

console.log(`\n▶ Buscando: ${query} (hasta ${max} negocios)\n`);
await page.goto(`https://www.google.com/maps/search/${encodeURIComponent(query)}?hl=es`, {
  waitUntil: 'domcontentloaded',
});
await acceptConsent();
await sleep(3000);
if (blocked(page)) {
  console.error(
    'Google pidió verificación (captcha). Resuélvelo en la ventana y vuelve a correr el script más tarde.',
  );
  await browser.close();
  process.exit(2);
}

// 1. Recorre la lista lateral hasta juntar suficientes enlaces de fichas.
const feed = page.locator('div[role="feed"]');
const links = new Set();
if (await feed.count()) {
  for (let i = 0; i < 25 && links.size < max; i++) {
    const hrefs = await page.$$eval('a[href*="/maps/place/"]', (as) => as.map((a) => a.href));
    hrefs.forEach((h) => links.add(h.split('?')[0] + '?hl=es'));
    const end = await page.locator('text=/Llegaste al final|reached the end/i').count();
    if (end) break;
    await feed.evaluate((el) => el.scrollBy(0, el.clientHeight * 0.9));
    await sleep(1200 + Math.random() * 1200);
  }
} else if (/\/maps\/place\//.test(page.url())) {
  links.add(page.url()); // la búsqueda cayó directo en una sola ficha
}
const targets = [...links].slice(0, max);
console.log(`  ${targets.length} fichas encontradas. Leyendo una por una con pausas…\n`);

const text = async (sel) =>
  (
    (await page
      .locator(sel)
      .first()
      .textContent({ timeout: 1500 })
      .catch(() => null)) ?? ''
  ).trim();
const attr = async (sel, name) =>
  (await page
    .locator(sel)
    .first()
    .getAttribute(name, { timeout: 1500 })
    .catch(() => null)) ?? '';
const clean = (s) => s.replace(/[-]/g, '').replace(/\s+/g, ' ').trim();

const items = [];
for (const [i, url] of targets.entries()) {
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('h1').first().waitFor({ timeout: 10_000 });
    await sleep(1200);
    if (blocked(page)) {
      console.error('\n⛔ Google pidió verificación. Guardo lo capturado y me detengo.');
      break;
    }
    const name = clean(await text('h1'));
    const category = clean(await text('button[jsaction*="category"]'));
    const address = clean(
      await text('button[data-item-id="address"] .fontBodyMedium, button[data-item-id="address"]'),
    );
    const phoneId = await attr('[data-item-id^="phone:tel:"]', 'data-item-id');
    const phone = phoneId.replace('phone:tel:', '');
    const website = await attr('a[data-item-id="authority"]', 'href');
    const ratingLabel = await text('div.F7nice span[aria-hidden="true"]');
    const reviewsLabel = await text('div.F7nice span[aria-label]');
    const hoursTable = await page
      .$$eval('table tr', (rows) =>
        rows
          .map((r) =>
            [...r.querySelectorAll('td')]
              .map((td) => td.textContent?.trim() ?? '')
              .filter(Boolean)
              .join(' '),
          )
          .filter(Boolean),
      )
      .catch(() => []);
    const finalUrl = page.url();
    const at =
      finalUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ??
      finalUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const rating = Number(ratingLabel.replace(',', '.'));
    const reviews = Number(reviewsLabel.replace(/\D/g, ''));
    const item = {
      name,
      category,
      address,
      phone,
      website: website && !website.includes('google.com') ? website : '',
      rating: Number.isFinite(rating) && rating > 0 ? rating : '',
      reviews: Number.isFinite(reviews) && reviews > 0 ? reviews : '',
      mapsUrl: finalUrl,
      hours: hoursTable.slice(0, 7).join(' | '),
      lat: at ? Number(at[1]) : '',
      lng: at ? Number(at[2]) : '',
    };
    if (item.name) {
      items.push(item);
      console.log(
        `  ${String(i + 1).padStart(2)}. ${item.name}${item.phone ? ' · ' + item.phone : ''}${item.rating ? ' · ★' + item.rating : ''}`,
      );
    }
  } catch (error) {
    console.log(
      `  ${String(i + 1).padStart(2)}. (no pude leer esta ficha: ${error.message.split('\n')[0]})`,
    );
  }
  await pause();
}
await browser.close();

if (!items.length) {
  console.error(
    '\nNo se capturó ningún negocio. Prueba otra búsqueda o exporta un CSV con otra herramienta.',
  );
  process.exit(3);
}

const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const slug = query
  .toLowerCase()
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
  .slice(0, 50);
const dir = join(process.cwd(), 'capturas');
await mkdir(dir, { recursive: true });
const cols = [
  'name',
  'category',
  'address',
  'phone',
  'website',
  'rating',
  'reviews',
  'mapsUrl',
  'hours',
  'lat',
  'lng',
];
const esc = (v) => {
  const s = String(v ?? '');
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = [cols.join(','), ...items.map((it) => cols.map((c) => esc(it[c])).join(','))].join(
  '\n',
);
const base = join(dir, `${stamp}_${slug}`);
await writeFile(
  `${base}.json`,
  JSON.stringify({ query, capturedAt: new Date().toISOString(), items }, null, 2),
);
await writeFile(`${base}.csv`, csv);
console.log(
  `\n✔ ${items.length} negocios guardados en:\n  ${base}.json\n  ${base}.csv\nSúbelo en /equipo/admin → Importar captura.\n`,
);
