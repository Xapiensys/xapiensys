/**
 * Avisa a Bing (y a los buscadores que usan IndexNow) de todas las URL del sitemap publicado.
 * Correr después de cada deploy a producción: npm run indexnow
 * Google no usa IndexNow; para Google, Search Console (sitemap + "Solicitar indexación").
 * La clave es pública por diseño: su archivo vive en public/<clave>.txt para probar el dominio.
 */
const HOST = 'xapiensys.com';
const KEY = 'e08f199c40b0c8893c9563ed41a42e34';

const xml = await (await fetch(`https://${HOST}/sitemap-0.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (urlList.length === 0) throw new Error('El sitemap no trajo URL.');

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: `https://${HOST}/${KEY}.txt`,
    urlList,
  }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} (${urlList.length} URL)`);
if (res.status >= 300) process.exit(1);
