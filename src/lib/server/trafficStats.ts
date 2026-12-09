/** Estadísticas del sitio para /admin/estadisticas. Solo servidor. */
import { and, count, countDistinct, desc, gte, isNotNull, sql } from 'drizzle-orm';
import { getDb, schema } from './db';

const pv = schema.pageViews;

export async function trafficStats(days: number) {
  const db = getDb();
  if (!db) return null;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const inRange = gte(pv.createdAt, since);
  const day = sql<string>`to_char(${pv.createdAt} at time zone 'America/Lima', 'YYYY-MM-DD')`;

  const [totals, byDay, topPages, topRefs, byDevice, leadsRange, leadsByDay] = await Promise.all([
    db
      .select({ views: count(), visitors: countDistinct(sql`${pv.visitor} || ${day}`) })
      .from(pv)
      .where(inRange),
    db
      .select({ d: day, views: count(), visitors: countDistinct(pv.visitor) })
      .from(pv)
      .where(inRange)
      .groupBy(sql`1`)
      .orderBy(sql`1`),
    db
      .select({ k: pv.path, n: count() })
      .from(pv)
      .where(inRange)
      .groupBy(pv.path)
      .orderBy(desc(count()))
      .limit(12),
    // Una visita (visitante y día) cuenta una vez, con el origen con que llegó.
    db
      .select({ k: sql<string | null>`v.k`, n: count() })
      .from(
        db
          .select({
            k: sql<string | null>`max(coalesce(${pv.utmSource}, ${pv.referrer}))`.as('k'),
          })
          .from(pv)
          .where(inRange)
          .groupBy(pv.visitor, day)
          .as('v'),
      )
      .groupBy(sql`1`)
      .orderBy(desc(count()))
      .limit(60),
    db.select({ k: pv.device, n: count() }).from(pv).where(inRange).groupBy(pv.device),
    db.select({ n: count() }).from(schema.leads).where(gte(schema.leads.createdAt, since)),
    db
      .select({
        d: sql<string>`to_char(${schema.leads.createdAt} at time zone 'America/Lima', 'YYYY-MM-DD')`,
        n: count(),
      })
      .from(schema.leads)
      .where(and(gte(schema.leads.createdAt, since), isNotNull(schema.leads.createdAt)))
      .groupBy(sql`1`),
  ]);

  // Serie completa (días sin visitas incluidos) en hora de Lima.
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' });
  const map = new Map(byDay.map((r) => [r.d, r]));
  const leadsMap = new Map(leadsByDay.map((r) => [r.d, Number(r.n)]));
  const series = Array.from({ length: days }, (_, i) => {
    const d = fmt.format(new Date(Date.now() - (days - 1 - i) * 24 * 60 * 60 * 1000));
    const r = map.get(d);
    return {
      d,
      views: Number(r?.views ?? 0),
      visitors: Number(r?.visitors ?? 0),
      leads: leadsMap.get(d) ?? 0,
    };
  });

  const views = Number(totals[0]?.views ?? 0);
  const visitors = Number(totals[0]?.visitors ?? 0);
  const leads = Number(leadsRange[0]?.n ?? 0);
  const deviceMap = Object.fromEntries(byDevice.map((r) => [r.k, Number(r.n)]));
  return {
    views,
    visitors,
    leads,
    conversion: visitors ? leads / visitors : null,
    mobileShare: views ? (deviceMap['movil'] ?? 0) / views : null,
    series,
    topPages: topPages.map((r) => ({ k: r.k, n: Number(r.n) })),
    topRefs: groupSources(topRefs),
  };
}

const SOURCES: [RegExp, string][] = [
  [/google/, 'Google'],
  [/bing/, 'Bing'],
  [/chatgpt|openai/, 'ChatGPT'],
  [/perplexity/, 'Perplexity'],
  [/gemini/, 'Gemini'],
  [/tiktok/, 'TikTok'],
  [/instagram|^ig$/, 'Instagram'],
  [/facebook|^fb$|^meta$/, 'Facebook'],
  [/youtube|youtu\.be/, 'YouTube'],
  [/linkedin|lnkd/, 'LinkedIn'],
  [/whatsapp|wa\.me/, 'WhatsApp'],
  [/^t\.co$|twitter|^x\.com$/, 'X'],
];

/** Une utm_source y referrer bajo un nombre legible ("tiktok" y "tiktok.com" son lo mismo). */
function groupSources(rows: { k: string | null; n: number | string }[]) {
  const acc = new Map<string, number>();
  for (const r of rows) {
    const raw = (r.k ?? '').toLowerCase().trim();
    const k = raw ? (SOURCES.find(([re]) => re.test(raw))?.[1] ?? raw) : 'Directo';
    acc.set(k, (acc.get(k) ?? 0) + Number(r.n));
  }
  return [...acc]
    .map(([k, n]) => ({ k, n }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 10);
}

/** Resumen de hoy (hora de Lima) para la barra del equipo en la web pública. */
export async function todayStats() {
  const db = getDb();
  if (!db) return null;
  const today = sql`(now() at time zone 'America/Lima')::date`;
  const [[v], [l]] = await Promise.all([
    db
      .select({ views: count(), visitors: countDistinct(pv.visitor) })
      .from(pv)
      .where(sql`(${pv.createdAt} at time zone 'America/Lima')::date = ${today}`),
    db
      .select({ n: count() })
      .from(schema.leads)
      .where(sql`(${schema.leads.createdAt} at time zone 'America/Lima')::date = ${today}`),
  ]);
  return {
    visitors: Number(v?.visitors ?? 0),
    views: Number(v?.views ?? 0),
    leads: Number(l?.n ?? 0),
  };
}
