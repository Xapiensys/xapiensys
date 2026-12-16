/**
 * Fotos del negocio para el PITCH y la demo (tabla `pitch_photos`). La primera (posición 0) es
 * la portada. Máx. MAX_PHOTOS por objetivo; cada una llega ya redimensionada desde el navegador.
 */
import { and, asc, eq, sql } from 'drizzle-orm';
import { getDb, schema } from './db';

export const MAX_PHOTOS = 8;
/** ~1,2 MB en base64: una foto de 1600 px en JPEG 0,82 pesa 200–450 KB. */
export const MAX_PHOTO_B64 = 1_600_000;
export const photoMimes = ['image/jpeg', 'image/webp'] as const;

const t = schema.pitchPhotos;

export interface PhotoRef {
  id: number;
  url: string;
  width: number;
  height: number;
}

export const photoUrl = (key: string) => `/api/equipo/foto/${key}`;

export async function listPhotos(prospectId: number): Promise<PhotoRef[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select({ id: t.id, key: t.key, width: t.width, height: t.height })
    .from(t)
    .where(eq(t.prospectId, prospectId))
    .orderBy(asc(t.position), asc(t.id));
  return rows.map((r) => ({ id: r.id, url: photoUrl(r.key), width: r.width, height: r.height }));
}

/** Devuelve la foto nueva o `null` si ya hay MAX_PHOTOS. */
export async function addPhoto(input: {
  prospectId: number;
  mime: (typeof photoMimes)[number];
  width: number;
  height: number;
  data: string;
}): Promise<PhotoRef | null> {
  const db = getDb();
  if (!db) throw new Error('sin base de datos');
  const [stats] = await db
    .select({
      n: sql<number>`count(*)::int`,
      last: sql<number>`coalesce(max(${t.position}), -1)::int`,
    })
    .from(t)
    .where(eq(t.prospectId, input.prospectId));
  const n = stats?.n ?? 0;
  const last = stats?.last ?? -1;
  if (n >= MAX_PHOTOS) return null;
  const key = crypto.randomUUID().replace(/-/g, '');
  const [row] = await db
    .insert(t)
    .values({ ...input, key, position: last + 1 })
    .returning({ id: t.id });
  return { id: row!.id, url: photoUrl(key), width: input.width, height: input.height };
}

export async function removePhoto(prospectId: number, id: number): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  const done = await db
    .delete(t)
    .where(and(eq(t.id, id), eq(t.prospectId, prospectId)))
    .returning({ id: t.id });
  return done.length > 0;
}

/** Pasa una foto a portada (posición 0) y corre las demás. */
export async function makeCover(prospectId: number, id: number): Promise<void> {
  const db = getDb();
  if (!db) return;
  const rows = await listPhotos(prospectId);
  const order = [id, ...rows.map((r) => r.id).filter((x) => x !== id)];
  await Promise.all(
    order.map((pid, position) =>
      db
        .update(t)
        .set({ position })
        .where(and(eq(t.id, pid), eq(t.prospectId, prospectId))),
    ),
  );
}

export async function photoByKey(key: string) {
  const db = getDb();
  if (!db || !/^[a-f0-9]{32}$/.test(key)) return null;
  const [row] = await db
    .select({ mime: t.mime, data: t.data })
    .from(t)
    .where(eq(t.key, key))
    .limit(1);
  return row ?? null;
}
