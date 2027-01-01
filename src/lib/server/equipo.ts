/**
 * Datos de /equipo (F11): objetivos, rutas, visitas, demos y sesiones de pitch.
 * Sin DATABASE_URL todo devuelve `null`/vacío y las páginas lo dicen: nunca un error crudo.
 */
import { and, asc, desc, eq, ilike, inArray, isNotNull, or, sql, type SQL } from 'drizzle-orm';
import { getDb, schema } from './db';
import { createLead } from './leads';
import { log } from './http';
import { normalizePhone } from '@/lib/phone';
import { dedupeKey, type CaptureRecord } from '@/lib/equipo/capture';
import {
  classifyRubro,
  coordsFromMapsUrl,
  guessDistrict,
  isMobilePe,
  orderRoute,
  productFit,
  prospectStatuses,
  scoreProspect,
  statusAfterVisit,
  type ProspectStatus,
  type VisitOutcome,
} from '@/lib/equipo/prospects';
import {
  demoSiteSchema,
  DEMO_LINK_DAYS,
  rubroIds,
  type DemoBusiness,
  type DemoSiteData,
  type RubroId,
} from '@/lib/pitch/contract';

export type Prospect = typeof schema.prospects.$inferSelect;
export type Visit = typeof schema.prospectVisits.$inferSelect;
export type DemoRow = typeof schema.demoSites.$inferSelect;

/** Fecha de hoy en Lima (YYYY-MM-DD). */
export const limaToday = (d = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(d);

const scored = (p: {
  rubro: RubroId;
  district: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviews: number | null;
  manualAdjust: number;
}) => {
  const s = scoreProspect(p);
  return { score: s.score, priority: s.priority, scoreParts: s.parts, productsFit: productFit(p) };
};

const asRubro = (v: string): RubroId =>
  (rubroIds as readonly string[]).includes(v) ? (v as RubroId) : 'otro';

/** Guarda una captura. Los nuevos entran como «Nuevo»; los repetidos solo refrescan datos de Maps. */
export async function importCapture(records: CaptureRecord[], rubroOverride?: RubroId) {
  const db = getDb();
  if (!db) return null;
  let added = 0;
  let updated = 0;
  for (const r of records) {
    const rubro = rubroOverride ?? classifyRubro(r.category, r.name);
    const coords =
      r.lat !== null && r.lng !== null ? { lat: r.lat, lng: r.lng } : coordsFromMapsUrl(r.mapsUrl);
    const phone = r.phone ? normalizePhone(r.phone, 'PE') : null;
    const district = guessDistrict(r.address);
    const maps = {
      name: r.name,
      rubro,
      category: r.category,
      address: r.address,
      district,
      phone,
      website: r.website,
      rating: r.rating,
      reviews: r.reviews,
      mapsUrl: r.mapsUrl,
      hours: r.hours,
      photos: r.photos,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    };
    const key = dedupeKey(r);
    const [existing] = await db
      .select()
      .from(schema.prospects)
      .where(eq(schema.prospects.dedupeKey, key))
      .limit(1);
    if (existing) {
      // Una lectura incompleta no borra lo que ya se sabía, ni pisa un rubro corregido a mano.
      const known = Object.fromEntries(
        Object.entries(maps).filter(([, v]) => v !== null && !(Array.isArray(v) && !v.length)),
      ) as Partial<typeof maps>;
      const next = {
        ...existing,
        ...known,
        rubro: rubroOverride ?? (existing.rubro === 'otro' ? rubro : asRubro(existing.rubro)),
      };
      await db
        .update(schema.prospects)
        .set({
          ...known,
          rubro: next.rubro,
          ...scored(next),
          updatedAt: new Date(),
        })
        .where(eq(schema.prospects.id, existing.id));
      updated += 1;
    } else {
      await db
        .insert(schema.prospects)
        .values({ dedupeKey: key, ...maps, ...scored({ ...maps, manualAdjust: 0 }) });
      added += 1;
    }
  }
  return { added, updated };
}

export async function createManualProspect(input: {
  name: string;
  rubro: RubroId;
  address: string | null;
  district: string | null;
  phone: string | null;
  notes: string | null;
}) {
  const db = getDb();
  if (!db) return null;
  const phone = input.phone ? normalizePhone(input.phone, 'PE') : null;
  const base = {
    name: input.name,
    rubro: input.rubro,
    address: input.address,
    district: input.district ?? guessDistrict(input.address),
    phone,
    website: null,
    rating: null,
    reviews: null,
  };
  const [row] = await db
    .insert(schema.prospects)
    .values({
      dedupeKey: `manual:${crypto.randomUUID()}`,
      ...base,
      notes: input.notes,
      origin: 'manual',
      ...scored({ ...base, manualAdjust: 0 }),
    })
    .returning({ id: schema.prospects.id });
  return row?.id ?? null;
}

export interface ProspectFilters {
  status?: string | null;
  priority?: string | null;
  rubro?: string | null;
  district?: string | null;
  q?: string | null;
}

export async function listProspects(f: ProspectFilters, limit = 200) {
  const db = getDb();
  if (!db) return null;
  const where: SQL[] = [];
  if (f.status && (prospectStatuses as readonly string[]).includes(f.status))
    where.push(eq(schema.prospects.status, f.status));
  else if (!f.status)
    where.push(sql`${schema.prospects.status} not in ('ganado','perdido','no_volver')`);
  if (f.priority && /^[ABC]$/.test(f.priority))
    where.push(eq(schema.prospects.priority, f.priority));
  if (f.rubro && (rubroIds as readonly string[]).includes(f.rubro))
    where.push(eq(schema.prospects.rubro, f.rubro));
  if (f.district) where.push(eq(schema.prospects.district, f.district));
  const q = f.q?.trim().slice(0, 60);
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    where.push(
      or(
        ilike(schema.prospects.name, like),
        ilike(schema.prospects.address, like),
        ilike(schema.prospects.category, like),
      )!,
    );
  }
  return db
    .select()
    .from(schema.prospects)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(schema.prospects.score), asc(schema.prospects.name))
    .limit(limit);
}

export async function prospectFacets() {
  const db = getDb();
  if (!db) return null;
  const [byStatus, districts, today] = await Promise.all([
    db
      .select({ k: schema.prospects.status, n: sql<number>`count(*)::int` })
      .from(schema.prospects)
      .groupBy(schema.prospects.status),
    db
      .select({ k: schema.prospects.district, n: sql<number>`count(*)::int` })
      .from(schema.prospects)
      .where(isNotNull(schema.prospects.district))
      .groupBy(schema.prospects.district)
      .orderBy(desc(sql`count(*)`))
      .limit(12),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(schema.prospectVisits)
      .where(
        sql`(${schema.prospectVisits.at} at time zone 'America/Lima')::date = ${limaToday()}::date`,
      ),
  ]);
  const [aCount] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.prospects)
    .where(
      and(
        eq(schema.prospects.priority, 'A'),
        sql`${schema.prospects.status} not in ('ganado','perdido','no_volver')`,
      ),
    );
  return {
    byStatus: Object.fromEntries(byStatus.map((r) => [r.k, r.n])) as Record<string, number>,
    districts: districts.map((d) => ({ name: d.k!, n: d.n })),
    visitsToday: today[0]?.n ?? 0,
    priorityA: aCount?.n ?? 0,
  };
}

export async function getProspect(id: number) {
  const db = getDb();
  if (!db) return null;
  const [p] = await db.select().from(schema.prospects).where(eq(schema.prospects.id, id)).limit(1);
  if (!p) return undefined;
  const [visits, demos] = await Promise.all([
    db
      .select()
      .from(schema.prospectVisits)
      .where(eq(schema.prospectVisits.prospectId, id))
      .orderBy(desc(schema.prospectVisits.at))
      .limit(30),
    db
      .select()
      .from(schema.demoSites)
      .where(eq(schema.demoSites.prospectId, id))
      .orderBy(desc(schema.demoSites.createdAt))
      .limit(10),
  ]);
  return { prospect: p, visits, demos };
}

export async function updateProspect(
  id: number,
  v: {
    status?: ProspectStatus | undefined;
    notes?: string | null | undefined;
    manualAdjust?: number | undefined;
    nextActionAt?: string | null | undefined;
    rubro?: RubroId | undefined;
  },
) {
  const db = getDb();
  if (!db) return false;
  const [p] = await db.select().from(schema.prospects).where(eq(schema.prospects.id, id)).limit(1);
  if (!p) return false;
  const clean = Object.fromEntries(
    Object.entries(v).filter(([, x]) => x !== undefined),
  ) as typeof v;
  const next = {
    ...p,
    rubro: v.rubro ?? asRubro(p.rubro),
    manualAdjust: v.manualAdjust ?? p.manualAdjust,
  };
  await db
    .update(schema.prospects)
    .set({ ...clean, ...scored(next), updatedAt: new Date() })
    .where(eq(schema.prospects.id, id));
  return true;
}

/** Agrega objetivos a la ruta de un día y la reordena por cercanía. */
export async function addToRoute(ids: number[], day = limaToday()) {
  const db = getDb();
  if (!db || !ids.length) return false;
  await db
    .update(schema.prospects)
    .set({
      routeDate: day,
      status: sql`case when ${schema.prospects.status} = 'nuevo' then 'en_ruta' else ${schema.prospects.status} end`,
      updatedAt: new Date(),
    })
    .where(inArray(schema.prospects.id, ids));
  await reorderRoute(day);
  return true;
}

/** Saca de la lista abierta los que no son cliente (rubro equivocado, cerrado, etc.). */
export async function discardProspects(ids: number[]) {
  const db = getDb();
  if (!db || !ids.length) return false;
  await db
    .update(schema.prospects)
    .set({ status: 'no_volver', routeDate: null, routeOrder: null, updatedAt: new Date() })
    .where(inArray(schema.prospects.id, ids));
  return true;
}

export async function removeFromRoute(id: number) {
  const db = getDb();
  if (!db) return false;
  await db
    .update(schema.prospects)
    .set({
      routeDate: null,
      routeOrder: null,
      status: sql`case when ${schema.prospects.status} = 'en_ruta' then 'nuevo' else ${schema.prospects.status} end`,
    })
    .where(eq(schema.prospects.id, id));
  return true;
}

async function reorderRoute(day: string) {
  const db = getDb();
  if (!db) return;
  const stops = await db
    .select({ id: schema.prospects.id, lat: schema.prospects.lat, lng: schema.prospects.lng })
    .from(schema.prospects)
    .where(eq(schema.prospects.routeDate, day))
    .orderBy(asc(schema.prospects.routeOrder), desc(schema.prospects.score));
  const ordered = orderRoute(stops);
  for (const [i, s] of ordered.entries()) {
    await db
      .update(schema.prospects)
      .set({ routeOrder: i + 1 })
      .where(eq(schema.prospects.id, s.id));
  }
}

export async function routeOf(day = limaToday()) {
  const db = getDb();
  if (!db) return null;
  return db
    .select()
    .from(schema.prospects)
    .where(eq(schema.prospects.routeDate, day))
    .orderBy(asc(schema.prospects.routeOrder));
}

/**
 * Registra una visita y mueve el estado. «Interesado» o «Compró» crean un lead XP-#### (fuente
 * `campo`) si aún no tiene, para seguir en /admin y /admin/clientes. Devuelve el código si se creó.
 */
export async function logVisit(
  id: number,
  v: {
    outcome: VisitOutcome;
    reason: string | null;
    note: string | null;
    contactName: string | null;
    contactPhone: string | null;
  },
): Promise<{ ok: boolean; leadCode?: string; leadSkipped?: boolean }> {
  const db = getDb();
  if (!db) return { ok: false };
  const [p] = await db.select().from(schema.prospects).where(eq(schema.prospects.id, id)).limit(1);
  if (!p) return { ok: false };
  await db
    .insert(schema.prospectVisits)
    .values({ prospectId: id, outcome: v.outcome, reason: v.reason, note: v.note });
  const status = statusAfterVisit[v.outcome];
  // No retroceder un objetivo que ya avanzó (p. ej. de «Propuesta» a «Visitado»).
  const rank = (s: string) => (prospectStatuses as readonly string[]).indexOf(s);
  const finalStatus =
    v.outcome === 'perdido' || v.outcome === 'ganado' || rank(status) > rank(p.status)
      ? status
      : p.status;
  let leadCode: string | undefined;
  let leadId = p.leadId;
  let leadSkipped = false;
  if ((v.outcome === 'interesado' || v.outcome === 'ganado') && !p.leadId) {
    // El lead necesita un WhatsApp: el del contacto o, si no hay, el del negocio solo si es celular.
    const phone = v.contactPhone ?? (isMobilePe(p.phone) ? p.phone : null);
    if (phone) {
      try {
        const lead = await createLead({
          source: 'campo',
          name: v.contactName ?? `Encargado de ${p.name}`,
          company: p.name,
          phone,
          needs: p.productsFit,
          sector: p.rubro,
          message: [p.address, v.note].filter(Boolean).join(' · ') || undefined,
          country: 'PE',
        });
        leadCode = lead.code;
        leadId = lead.id;
      } catch (error) {
        log('equipo.lead', error);
        leadSkipped = true;
      }
    } else leadSkipped = true;
  }
  await db
    .update(schema.prospects)
    .set({
      status: finalStatus,
      leadId,
      updatedAt: new Date(),
      ...(v.note
        ? { notes: [p.notes, `${limaToday()}: ${v.note}`].filter(Boolean).join('\n') }
        : {}),
    })
    .where(eq(schema.prospects.id, id));
  return { ok: true, ...(leadCode ? { leadCode } : {}), leadSkipped };
}

export const businessOf = (p: Prospect): DemoBusiness => {
  const b: DemoBusiness = { name: p.name.slice(0, 80), rubro: asRubro(p.rubro) };
  if (p.category) b.category = p.category.slice(0, 80);
  if (p.district) b.district = p.district.slice(0, 60);
  if (p.address) b.address = p.address.slice(0, 160);
  if (p.phone) b.phone = p.phone.slice(0, 32);
  if (p.hours.length) b.hours = p.hours.slice(0, 7).map((h) => h.slice(0, 60));
  if (p.rating !== null) b.rating = p.rating;
  if (p.reviews !== null) b.reviews = p.reviews;
  if (p.mapsUrl && /^https?:\/\//.test(p.mapsUrl)) b.mapsUrl = p.mapsUrl.slice(0, 600);
  if (p.website && /^https?:\/\//.test(p.website)) b.website = p.website.slice(0, 300);
  return b;
};

const newToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(15));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

export async function saveDemo(prospectId: number, data: DemoSiteData, replaceId?: number) {
  const db = getDb();
  if (!db) return null;
  const valid = demoSiteSchema.parse(data);
  if (replaceId) {
    await db
      .update(schema.demoSites)
      .set({ data: valid, status: 'borrador', updatedAt: new Date() })
      .where(and(eq(schema.demoSites.id, replaceId), eq(schema.demoSites.prospectId, prospectId)));
    return replaceId;
  }
  const [row] = await db
    .insert(schema.demoSites)
    .values({ prospectId, token: newToken(), data: valid })
    .returning({ id: schema.demoSites.id });
  return row?.id ?? null;
}

export async function setDemoStatus(id: number, action: 'aprobar' | 'compartir' | 'borrador') {
  const db = getDb();
  if (!db) return false;
  const set =
    action === 'compartir'
      ? {
          status: 'aprobada',
          expiresAt: new Date(Date.now() + DEMO_LINK_DAYS * 86_400_000),
          updatedAt: new Date(),
        }
      : { status: action === 'aprobar' ? 'aprobada' : 'borrador', updatedAt: new Date() };
  await db.update(schema.demoSites).set(set).where(eq(schema.demoSites.id, id));
  return true;
}

export async function getDemo(id: number) {
  const db = getDb();
  if (!db) return null;
  const [row] = await db
    .select({ demo: schema.demoSites, prospect: schema.prospects })
    .from(schema.demoSites)
    .innerJoin(schema.prospects, eq(schema.prospects.id, schema.demoSites.prospectId))
    .where(eq(schema.demoSites.id, id))
    .limit(1);
  if (!row) return undefined;
  const data = demoSiteSchema.safeParse(row.demo.data);
  return data.success ? { ...row, data: data.data } : undefined;
}

/**
 * Demo por token. El dueño solo ve las aprobadas y vigentes (`expired` si pasó su plazo); el equipo,
 * con su sesión, también los borradores: así la abre desde el pitch.
 */
export async function demoByToken(
  token: string,
  { count, team = false }: { count: boolean; team?: boolean },
) {
  const db = getDb();
  if (!db || !/^[\w-]{16,32}$/.test(token)) return null;
  const [row] = await db
    .select()
    .from(schema.demoSites)
    .where(eq(schema.demoSites.token, token))
    .limit(1);
  if (!row || (row.status !== 'aprobada' && !team)) return null;
  if (row.expiresAt && row.expiresAt.getTime() < Date.now() && !team)
    return { expired: true as const, row };
  const data = demoSiteSchema.safeParse(row.data);
  if (!data.success) return null;
  if (count)
    await db
      .update(schema.demoSites)
      .set({ views: sql`${schema.demoSites.views} + 1`, lastViewAt: new Date() })
      .where(eq(schema.demoSites.id, row.id));
  return { expired: false as const, row, data: data.data };
}

export async function listDemos(onlyApproved: boolean) {
  const db = getDb();
  if (!db) return null;
  return db
    .select({
      id: schema.demoSites.id,
      token: schema.demoSites.token,
      status: schema.demoSites.status,
      expiresAt: schema.demoSites.expiresAt,
      views: schema.demoSites.views,
      updatedAt: schema.demoSites.updatedAt,
      prospectId: schema.prospects.id,
      name: schema.prospects.name,
      rubro: schema.prospects.rubro,
      category: schema.prospects.category,
      website: schema.prospects.website,
      data: schema.demoSites.data,
      wantedAt: schema.demoSites.wantedAt,
      publishedAt: schema.demoSites.publishedAt,
      district: schema.prospects.district,
      routeDate: schema.prospects.routeDate,
      routeOrder: schema.prospects.routeOrder,
    })
    .from(schema.demoSites)
    .innerJoin(schema.prospects, eq(schema.prospects.id, schema.demoSites.prospectId))
    .where(onlyApproved ? eq(schema.demoSites.status, 'aprobada') : undefined)
    .orderBy(desc(schema.demoSites.updatedAt))
    .limit(60);
}

export async function logPitch(demoId: number, mode: string, scenes: { id: string; ms: number }[]) {
  const db = getDb();
  if (!db) return false;
  const totalMs = scenes.reduce((s, x) => s + x.ms, 0);
  await db.insert(schema.pitchSessions).values({ demoId, mode, scenes, totalMs });
  return true;
}

/** Embudo real para la pantalla de resultados (solo datos medidos). */
export async function funnel() {
  const db = getDb();
  if (!db) return null;
  const [visits, pitches, byRubro] = await Promise.all([
    db
      .select({ k: schema.prospectVisits.outcome, n: sql<number>`count(*)::int` })
      .from(schema.prospectVisits)
      .groupBy(schema.prospectVisits.outcome),
    db
      .select({
        n: sql<number>`count(*)::int`,
        ms: sql<number>`coalesce(avg(${schema.pitchSessions.totalMs}),0)::int`,
      })
      .from(schema.pitchSessions),
    db
      .select({
        rubro: schema.prospects.rubro,
        total: sql<number>`count(*)::int`,
        demo: sql<number>`count(*) filter (where ${schema.prospects.status} in ('demo','interesado','propuesta','ganado'))::int`,
        ganado: sql<number>`count(*) filter (where ${schema.prospects.status} = 'ganado')::int`,
      })
      .from(schema.prospects)
      .groupBy(schema.prospects.rubro),
  ]);
  return {
    visits: Object.fromEntries(visits.map((v) => [v.k, v.n])) as Record<string, number>,
    pitches: pitches[0] ?? { n: 0, ms: 0 },
    byRubro,
  };
}
