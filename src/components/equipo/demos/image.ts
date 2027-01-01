/** Imágenes en el navegador: reducir, convertir y leer colores sin gastar servidor. */
import type { DemoPhoto } from '@/lib/pitch/contract';

const MAX_BYTES = 900_000;

function load(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('formato'));
    };
    img.src = url;
  });
}

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Reduce a WebP (o JPEG/PNG donde el navegador no escribe WebP) por debajo del límite. */
export async function shrink(blob: Blob, side: number, alpha = false): Promise<Blob> {
  const img = await load(blob);
  // Un SVG sin medidas propias llega con 0: se dibuja al tamaño pedido.
  const w = img.naturalWidth || side;
  const h = img.naturalHeight || side;
  const vector = blob.type.includes('svg');
  let scale = vector ? side / Math.max(w, h) : Math.min(1, side / Math.max(w, h));
  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    let out = await encode(canvas, 'image/webp', 0.84 - attempt * 0.06);
    if (out?.type !== 'image/webp')
      out = await encode(canvas, alpha ? 'image/png' : 'image/jpeg', 0.84 - attempt * 0.06);
    if (out && out.size <= MAX_BYTES) return out;
    scale *= 0.8;
  }
  throw new Error('pesado');
}

/** Portada para celular: el centro que se ve en una pantalla vertical, sin bajar la nitidez. */
export async function phoneCover(blob: Blob, ratio: number): Promise<Blob | null> {
  const img = await load(blob);
  const { naturalWidth: w, naturalHeight: h } = img;
  const cw = Math.min(w, Math.round(h * ratio));
  const scale = Math.min(1, 1000 / Math.max(cw, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cw * scale);
  canvas.height = Math.round(h * scale);
  canvas
    .getContext('2d')!
    .drawImage(img, (w - cw) / 2, 0, cw, h, 0, 0, canvas.width, canvas.height);
  const out = await encode(canvas, 'image/webp', 0.8);
  return out?.type === 'image/webp' && out.size < blob.size * 0.8 ? out : null;
}

const reasons: Record<string, string> = {
  formato: 'Ese archivo no es una imagen que pueda leer. Prueba con JPG, PNG o WebP.',
  pesado: 'La imagen pesa demasiado incluso reducida.',
  lleno: 'Esta demo ya tiene el máximo de imágenes. Quita alguna primero.',
  unauthorized: 'Tu sesión venció. Vuelve a ingresar en otra pestaña y reintenta.',
  bloqueado: 'Esa dirección no es pública.',
  url: 'La dirección no es válida.',
  tipo: 'En esa dirección no hay una imagen.',
  sin_respuesta: 'Ese sitio no respondió o no deja leer sus imágenes. Descárgala y súbela aquí.',
  red_social:
    'Facebook, Instagram y TikTok piden iniciar sesión. Guarda las fotos desde tu cuenta y arrástralas aquí.',
  limite: 'Se alcanzó el límite por hora. Espera un poco.',
};
export const reason = (code: unknown) =>
  reasons[String(code)] ?? 'No se pudo completar. Revisa tu conexión y reintenta.';

export async function upload(
  prospectId: number,
  source: Blob,
  opts: { side?: number; alpha?: boolean; origin?: 'web' | 'subida' } = {},
): Promise<DemoPhoto> {
  const body = await shrink(source, opts.side ?? 1600, opts.alpha);
  const res = await fetch(
    `/api/equipo/media?prospecto=${prospectId}&origen=${opts.origin ?? 'subida'}`,
    { method: 'POST', headers: { 'content-type': body.type }, body },
  );
  const json = (await res.json().catch(() => ({}))) as { photo?: DemoPhoto; error?: string };
  if (!json.photo) throw new Error(json.error ?? 'red');
  return json.photo;
}

/** Trae una imagen pública a través del servidor (el navegador no puede leer otros dominios). */
export async function remoteImage(url: string): Promise<Blob> {
  const res = await fetch(`/api/equipo/traer?u=${encodeURIComponent(url)}`);
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(json.error ?? 'sin_respuesta');
  }
  return res.blob();
}

const hex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** Colores con más presencia y vida de una imagen (logo o portada), listos como acento. */
export async function colorsOf(src: string, max = 4): Promise<string[]> {
  const blob = await fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('red'))));
  const img = await load(blob);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 72;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, 72, 72);
  const { data } = ctx.getImageData(0, 0, 72, 72);
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!];
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    const sat = hi ? (hi - lo) / hi : 0;
    if (a < 200 || sat < 0.35 || hi < 60) continue;
    const d = hi - lo;
    const hue = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const key = Math.floor(hue * 3);
    const it = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    const weight = sat * sat;
    it.n += weight;
    it.r += r * weight;
    it.g += g * weight;
    it.b += b * weight;
    buckets.set(key, it);
  }
  const total = [...buckets.values()].reduce((s, b) => s + b.n, 0);
  return [...buckets.values()]
    .filter((b) => b.n > total * 0.06)
    .sort((a, b) => b.n - a.n)
    .slice(0, max)
    .map((b) => hex(b.r / b.n, b.g / b.n, b.b / b.n));
}
