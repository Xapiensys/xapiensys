/*
 * Service Worker de /equipo (F11): el PITCH y la ruta del día se abren sin conexión.
 * Alcance /equipo/ (lo registra EquipoLayout). Páginas: red primero y copia de respaldo;
 * /_astro y /fonts: caché primero (nombres con hash, inmutables). Nunca toca /api ni POST.
 */
const VERSION = 'eq-v3';
// La cinemática y el estudio siempre necesitan validar la sesión o la firma en el servidor.
const needsAccess = (url) =>
  url.pathname.startsWith('/equipo/contenido') ||
  // Una copia vieja del editor o de la vista previa haría perder cambios.
  url.pathname.startsWith('/equipo/demos') ||
  /^\/equipo\/pitch\/*$/.test(url.pathname);

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('eq-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const offlinePage = () =>
  new Response(
    '<!doctype html><html lang="es-PE"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title><body style="background:#050608;color:#f4f5f7;font-family:system-ui;display:grid;place-content:center;min-height:100vh;text-align:center;padding:24px"><h1 style="font-weight:300">Sin conexión</h1><p>Esta pantalla no se abrió antes con internet. Abre el pitch una vez con señal y quedará guardado.</p><p><a style="color:#00ddeb" href="/equipo/pitch/demos">Volver a PITCH</a></p></body></html>',
    { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } },
  );

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || needsAccess(url)) return;

  if (url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/fonts/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              void caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === 'navigate' && url.pathname.startsWith('/equipo/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Solo se guarda la página real (no el login al que redirige una sesión vencida).
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            void caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req, { ignoreSearch: false })
            .then((hit) => hit || caches.match(req, { ignoreSearch: true }))
            .then((hit) => hit || offlinePage()),
        ),
    );
  }
});

// La página de PITCH pide guardar la ruta de hoy: fichas y pitch listos para abrir sin señal.
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'precache' || !Array.isArray(data.urls)) return;
  const urls = data.urls
    .filter((u) => typeof u === 'string' && u.startsWith('/equipo/') && !needsAccess(new URL(u, self.location.origin)))
    .slice(0, 40);
  event.waitUntil(
    caches.open(VERSION).then(async (cache) => {
      let saved = 0;
      for (const u of urls) {
        try {
          const res = await fetch(u, { credentials: 'same-origin' });
          if (res.ok && !res.redirected) {
            const html = await res.clone().text();
            await cache.put(new Request(new URL(u, self.location.origin)), res);
            saved += 1;
            // También sus estilos y scripts, por si esa pantalla nunca se abrió con señal.
            const assets = new Set(html.match(/\/_astro\/[\w.-]+\.(?:js|css)/g) ?? []);
            for (const a of assets) {
              if (!(await cache.match(a))) {
                const r = await fetch(a).catch(() => null);
                if (r?.ok) await cache.put(a, r);
              }
            }
          }
        } catch {
          /* sin señal: se intenta en la próxima visita */
        }
      }
      event.ports[0]?.postMessage({ saved });
    }),
  );
});
