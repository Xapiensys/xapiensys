import type { APIRoute } from 'astro';

export const prerender = false;

const GITHUB_APK_URL = 'https://github.com/Xapiensys/koti/releases/latest/download/Koti.apk';
const FALLBACK_PWA_URL = 'https://xapiensys.com/koti/index.html?instalar=android';

/**
 * Entrega el APK oficial firmado de Koti cuando está publicado en GitHub Releases;
 * si aún no existe el release, redirige sin error 404 al instalador directo PWA para Android.
 */
export const GET: APIRoute = async () => {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const check = await fetch(GITHUB_APK_URL, {
      method: 'HEAD',
      redirect: 'manual',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (check.status === 200 || check.status === 301 || check.status === 302) {
      return Response.redirect(GITHUB_APK_URL, 302);
    }
  } catch {
    // Fallback limpio a la versión instalable web de Koti
  }

  return Response.redirect(FALLBACK_PWA_URL, 302);
};
