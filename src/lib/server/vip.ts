/**
 * Acceso VIP a las apps: la clave vive SOLO en la variable de entorno VIP_ACCESS_KEY (el repo es
 * público; CLAUDE.md: secretos nunca en el repo ni en el bundle). Si coincide, /api/vip devuelve
 * los enlaces reales de descarga y apertura, que ya no están en el HTML estático.
 *
 * Límite honesto: es un bloqueo de presentación, no un DRM. Los archivos siguen en GitHub Releases
 * y las apps web en sus URLs; quien ya tenga un enlace puede compartirlo.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { VIP_ACCESS_KEY } from 'astro:env/server';
import { getReadyProducts } from '../productos';
import { xQuoteApp, type VipLink, type VipLinks } from '../vipLinks';

export const vipEnabled = (): boolean => Boolean(VIP_ACCESS_KEY && VIP_ACCESS_KEY.length >= 8);

/** Comparación en tiempo constante (sobre hashes de igual longitud). */
export function checkVipKey(candidate: string): boolean {
  if (!vipEnabled()) return false;
  const a = createHash('sha256').update(candidate).digest();
  const b = createHash('sha256').update(VIP_ACCESS_KEY!).digest();
  return timingSafeEqual(a, b);
}

/**
 * X-Quote como app: hoy es Koti (la app de cotizaciones que X-Quote reemplazó en el catálogo).
 * TODO(xapiensys): si X-Quote tiene su propia app o URL, cámbiala aquí.
 */
const xQuoteUrls: Record<VipLink['platform'], string> = {
  web: '/koti/index.html',
  android: '/api/koti-apk',
  windows: '/koti/Koti-PC-1.0.0.exe',
};
const xQuoteLinks: VipLink[] = xQuoteApp.platforms.map((pl) => ({
  ...pl,
  url: xQuoteUrls[pl.platform],
}));

export async function vipLinks(): Promise<VipLinks> {
  const products = await getReadyProducts();
  const links: VipLinks = { 'x-quote': xQuoteLinks };
  for (const p of products) {
    links[p.id] = p.data.platforms.map((pl) => ({
      platform: pl.id,
      label: pl.cta,
      url: pl.url,
      kind: pl.kind,
    }));
  }
  return links;
}
