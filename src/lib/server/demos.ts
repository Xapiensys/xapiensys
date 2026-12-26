/**
 * Preparador de demos (F12): crear en un paso, guardar mientras se edita, publicar y mostrar como
 * caso. Las fotos viven en `demo_media`; el resto, en `demo_sites.data` (contract.ts).
 */
import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';
import { createHash } from 'node:crypto';
import {
  demoSiteSchema,
  type DemoSiteData,
  type PaletteId,
  type RubroId,
} from '@/lib/pitch/contract';
import { accentCss } from '@/lib/pitch/demoView';
import { getDb, schema } from './db';
import { businessOf, getProspect, saveDemo } from './equipo';
import { forjar } from './forja';
import { importMapsPhotos } from './media';

/** CSS del color de marca y su hash para la CSP (los atributos `style` están bloqueados). */
export function accentStyle(data: DemoSiteData) {
  const css = accentCss(data);
  if (!css) return null;
  const hash = createHash('sha256').update(css).digest('base64');
  return { css, hash: `sha256-${hash}` as const };
}

/** Arma la demo de un objetivo con sus datos y fotos de Maps. Si ya tenía una, la devuelve. */
export async function prepareDemo(
  prospectId: number,
  opts: { useAi?: boolean; palette?: PaletteId } = {},
): Promise<number | null> {
  const found = await getProspect(prospectId);
  if (!found) return null;
  if (found.demos[0]) return found.demos[0].id;
  const [data, photos] = await Promise.all([
    forjar(businessOf(found.prospect), opts),
    importMapsPhotos(prospectId, found.prospect.photos),
  ]);
  return saveDemo(prospectId, { ...data, photos });
}

/**
 * Guarda desde el editor sin tocar el estado: una demo ya enviada sigue abriendo mientras se
 * corrige. `rev` evita pisar lo que otra persona del equipo guardó después.
 */
export async function updateDemoData(id: number, data: DemoSiteData, rev: number) {
  const db = getDb();
  if (!db) return null;
  const updatedAt = new Date(Math.max(Date.now(), rev + 1));
  const [row] = await db
    .update(schema.demoSites)
    .set({ data, updatedAt })
    .where(
      and(
        eq(schema.demoSites.id, id),
        sql`date_trunc('milliseconds', ${schema.demoSites.updatedAt}) = ${new Date(rev).toISOString()}::timestamptz`,
      ),
    )
    .returning({ prospectId: schema.demoSites.prospectId });
  if (!row) return 'conflicto' as const;
  // Lo que se averiguó al preparar la demo completa la ficha, sin pisar lo que ya tenía.
  const b = data.business;
  await db
    .update(schema.prospects)
    .set({
      phone: sql`coalesce(${schema.prospects.phone}, ${b.phone ?? null})`,
      address: sql`coalesce(${schema.prospects.address}, ${b.address ?? null})`,
      district: sql`coalesce(${schema.prospects.district}, ${b.district ?? null})`,
      website: sql`coalesce(${schema.prospects.website}, ${b.website ?? null})`,
    })
    .where(eq(schema.prospects.id, row.prospectId));
  return updatedAt.getTime();
}

/** El dueño tocó «Quiero esta web». */
export async function markWanted(token: string) {
  const db = getDb();
  if (!db) return false;
  const [row] = await db
    .update(schema.demoSites)
    .set({ wantedAt: sql`coalesce(${schema.demoSites.wantedAt}, now())` })
    .where(and(eq(schema.demoSites.token, token), eq(schema.demoSites.status, 'aprobada')))
    .returning({ prospectId: schema.demoSites.prospectId });
  if (!row) return false;
  await db
    .update(schema.prospects)
    .set({ status: 'interesado', updatedAt: new Date() })
    .where(
      and(
        eq(schema.prospects.id, row.prospectId),
        sql`${schema.prospects.status} in ('nuevo','en_ruta','visitado','demo')`,
      ),
    );
  return true;
}

/** Qué falta para entregar la web. Vacío = lista. */
export function missingToPublish(d: DemoSiteData): string[] {
  const out: string[] = [];
  if (d.itemsExample) out.push('Cambia los productos y precios de ejemplo por los reales.');
  if (!d.photos?.length && d.template !== 'clasica')
    out.push('Sube al menos una foto del negocio: la portada es de muestra.');
  if (!d.business.phone) out.push('Agrega el WhatsApp del negocio: ahí llegan los pedidos.');
  return out;
}

export async function publishDemo(
  id: number,
  v: { domain: string; repo: string | null; caseOk: boolean; caseSummary: string | null },
) {
  const db = getDb();
  if (!db) return false;
  const [row] = await db
    .update(schema.demoSites)
    .set({ ...v, publishedAt: sql`coalesce(${schema.demoSites.publishedAt}, now())` })
    .where(eq(schema.demoSites.id, id))
    .returning({ prospectId: schema.demoSites.prospectId });
  if (!row) return false;
  await db
    .update(schema.prospects)
    .set({ status: 'ganado', updatedAt: new Date() })
    .where(eq(schema.prospects.id, row.prospectId));
  return true;
}

/** Al compartir un pitch se abre la web que lleva dentro, al menos por el mismo plazo. */
export async function shareWithPitch(path: string, until: number) {
  const db = getDb();
  if (!db) return;
  const s = schema.demoSites;
  await db
    .update(s)
    .set({
      status: 'aprobada',
      expiresAt: sql`greatest(${s.expiresAt}, ${new Date(until).toISOString()}::timestamptz)`,
    })
    .where(eq(s.token, path.replace('/p/', '')));
}

export const stages = ['quiere', 'enviada', 'lista', 'borrador', 'publicada'] as const;
export type Stage = (typeof stages)[number];

/** Demos con lo justo para armar su pitch. Manda lo editado en la demo sobre la ficha de Maps. */
export async function demoBoard() {
  const db = getDb();
  if (!db) return null;
  const s = schema.demoSites;
  const rows = await db
    .select({
      id: s.id,
      token: s.token,
      status: s.status,
      expiresAt: s.expiresAt,
      views: s.views,
      wantedAt: s.wantedAt,
      publishedAt: s.publishedAt,
      domain: s.domain,
      cover: sql<string | null>`${s.data}->'photos'->0->>'src'`,
      bits: sql<unknown>`jsonb_build_object('photos', ${s.data}->'photos', 'items', ${s.data}->'items', 'itemsExample', ${s.data}->'itemsExample')`,
      name: sql<string>`coalesce(${s.data}->'business'->>'name', ${schema.prospects.name})`,
      rubro: sql<string>`coalesce(${s.data}->'business'->>'rubro', ${schema.prospects.rubro})`,
      category: sql<
        string | null
      >`coalesce(${s.data}->'business'->>'category', ${schema.prospects.category})`,
      website: sql<
        string | null
      >`coalesce(${s.data}->'business'->>'website', ${schema.prospects.website})`,
      district: sql<
        string | null
      >`coalesce(${s.data}->'business'->>'district', ${schema.prospects.district})`,
      routeDate: schema.prospects.routeDate,
      routeOrder: schema.prospects.routeOrder,
    })
    .from(s)
    .innerJoin(schema.prospects, eq(schema.prospects.id, s.prospectId))
    .orderBy(desc(s.updatedAt))
    .limit(120);
  return rows.map((r) => ({
    ...r,
    stage: (r.publishedAt
      ? 'publicada'
      : r.wantedAt
        ? 'quiere'
        : r.status !== 'aprobada'
          ? 'borrador'
          : r.expiresAt
            ? 'enviada'
            : 'lista') as Stage,
  }));
}

export type DemoRow = NonNullable<Awaited<ReturnType<typeof demoBoard>>>[number];

export interface PublicCase {
  name: string;
  rubro: RubroId;
  district: string | null;
  domain: string;
  summary: string | null;
  cover: string | null;
}

/** Casos para /proyectos: solo webs entregadas y con el permiso del cliente marcado. */
export async function publicCases(): Promise<PublicCase[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select()
    .from(schema.demoSites)
    .where(
      and(
        eq(schema.demoSites.caseOk, true),
        isNotNull(schema.demoSites.publishedAt),
        isNotNull(schema.demoSites.domain),
      ),
    )
    .orderBy(desc(schema.demoSites.publishedAt))
    .limit(12);
  return rows.flatMap((r) => {
    const d = demoSiteSchema.safeParse(r.data);
    if (!d.success) return [];
    const b = d.data.business;
    return [
      {
        name: b.name,
        rubro: b.rubro,
        district: b.district ?? null,
        domain: r.domain!,
        summary: r.caseSummary,
        cover: d.data.photos?.[0]?.src ?? null,
      },
    ];
  });
}

/** Los objetivos con mejor puntaje que aún no tienen demo: el siguiente trabajo del equipo. */
export async function withoutDemo(limit = 6) {
  const db = getDb();
  if (!db) return [];
  const p = schema.prospects;
  return db
    .select({
      id: p.id,
      name: p.name,
      rubro: p.rubro,
      district: p.district,
      photos: sql<number>`coalesce(cardinality(${p.photos}), 0)::int`,
    })
    .from(p)
    .where(
      and(
        sql`${p.status} not in ('ganado','perdido','no_volver')`,
        sql`not exists (select 1 from ${schema.demoSites} where ${schema.demoSites.prospectId} = ${p.id})`,
      ),
    )
    .orderBy(desc(p.score))
    .limit(limit);
}
