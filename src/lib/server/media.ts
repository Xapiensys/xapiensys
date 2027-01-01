/**
 * Fotos de las demos (tabla `demo_media`). Entran ya comprimidas: el navegador reduce las que se
 * suben y Google entrega las de Maps en WebP a la medida pedida. Costo extra: ninguno.
 */
import { randomBytes } from 'node:crypto';
import { and, count, eq } from 'drizzle-orm';
import { MAX_PHOTOS, type DemoPhoto } from '@/lib/pitch/contract';
import { getDb, schema } from './db';
import { log } from './http';
import { fetchPublic, imageInfo } from './remote';

export const MAX_IMAGE_BYTES = 900_000;
/** Portada, galería, logo y fotos de productos. */
const MAX_PER_PROSPECT = MAX_PHOTOS + 24;

export type MediaOrigin = 'maps' | 'web' | 'subida';

export async function saveMedia(
  prospectId: number,
  body: Buffer,
  origin: MediaOrigin,
  sourceUrl: string | null = null,
): Promise<DemoPhoto | 'formato' | 'pesado' | 'lleno' | null> {
  const db = getDb();
  if (!db) return null;
  if (body.length > MAX_IMAGE_BYTES) return 'pesado';
  const info = imageInfo(body);
  if (!info) return 'formato';
  const [used] = await db
    .select({ n: count() })
    .from(schema.demoMedia)
    .where(eq(schema.demoMedia.prospectId, prospectId));
  if ((used?.n ?? 0) >= MAX_PER_PROSPECT) return 'lleno';
  const key = `${randomBytes(16).toString('base64url')}.${info.ext}`;
  await db.insert(schema.demoMedia).values({
    prospectId,
    key,
    origin,
    sourceUrl: sourceUrl?.slice(0, 1500) ?? null,
    mime: info.mime,
    width: info.w,
    height: info.h,
    size: body.length,
    data: body,
  });
  return { src: `/p/foto/${key}`, w: info.w, h: info.h };
}

export async function readMedia(key: string) {
  const db = getDb();
  if (!db || !/^[\w-]{22}\.(webp|jpg|png)$/.test(key)) return null;
  const [row] = await db
    .select({ mime: schema.demoMedia.mime, data: schema.demoMedia.data })
    .from(schema.demoMedia)
    .where(eq(schema.demoMedia.key, key))
    .limit(1);
  return row ?? null;
}

export async function deleteMedia(prospectId: number, src: string) {
  const db = getDb();
  if (!db) return false;
  await db
    .delete(schema.demoMedia)
    .where(
      and(
        eq(schema.demoMedia.prospectId, prospectId),
        eq(schema.demoMedia.key, src.replace('/p/foto/', '')),
      ),
    );
  return true;
}

/** Copia las fotos vistas en Maps. Las que ya no abren (los enlaces caducan) se saltan. */
export async function importMapsPhotos(prospectId: number, urls: string[]): Promise<DemoPhoto[]> {
  const got = await Promise.allSettled(
    urls.slice(0, 6).map(async (u) => {
      const { body } = await fetchPublic(`${u}=w1600-h1600-k-no-rw`, {
        maxBytes: MAX_IMAGE_BYTES,
        accept: /^image\//,
      });
      return { u, body };
    }),
  );
  const out: DemoPhoto[] = [];
  for (const r of got) {
    if (r.status === 'rejected') {
      log('media.maps', r.reason);
      continue;
    }
    const saved = await saveMedia(prospectId, r.value.body, 'maps', r.value.u);
    if (saved && typeof saved !== 'string') out.push(saved);
  }
  return out;
}
