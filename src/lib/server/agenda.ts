/**
 * Agenda de reels (/admin/agenda). Las ideas vienen de videos-agencia (`agenda/*.md` → data.json);
 * las decisiones del equipo (elegir, mover de día, marcar hecho) se guardan en `agenda_picks`
 * y mandan sobre lo que dice el archivo.
 */
import { inArray, sql } from 'drizzle-orm';
import { getDb, schema } from './db';
import { agendaEstados } from './schema';
import type { AgendaIdea, AgendaSemana } from './guiones';

export type AgendaEstado = (typeof agendaEstados)[number];
export const CANALES = ['xapiensys', 'jefferson'] as const;
export type Canal = (typeof CANALES)[number];

export interface IdeaEfectiva extends AgendaIdea {
  diaOriginal: string;
  estadoOriginal: AgendaIdea['estado'];
  hecho: boolean;
  orden: number;
}

/** Fecha de hoy en Lima (AAAA-MM-DD): el equipo trabaja en hora peruana, no en la del servidor. */
export const hoyLima = (now = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

export const sumarDias = (iso: string, n: number): string => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const diasDe = (s: AgendaSemana): string[] =>
  Array.from({ length: s.dias }, (_, i) => sumarDias(s.inicio, i));

/** La semana que contiene `hoy`; si ninguna, la próxima por empezar; si no, la última. */
export function semanaActual(semanas: AgendaSemana[], hoy: string): AgendaSemana | null {
  if (!semanas.length) return null;
  const orden = [...semanas].sort((a, b) => a.inicio.localeCompare(b.inicio));
  return (
    orden.find((s) => s.inicio <= hoy && hoy <= sumarDias(s.inicio, s.dias - 1)) ??
    orden.find((s) => s.inicio > hoy) ??
    orden[orden.length - 1]!
  );
}

/** Une las ideas del archivo con lo decidido en la base. Sin base, devuelve el archivo tal cual. */
export async function ideasEfectivas(
  semana: AgendaSemana,
): Promise<{ ideas: IdeaEfectiva[]; db: boolean }> {
  const base = semana.ideas.map((i, k) => ({
    ...i,
    diaOriginal: i.dia,
    estadoOriginal: i.estado,
    hecho: false,
    orden: k,
  }));
  const db = getDb();
  if (!db || !base.length) return { ideas: base, db: Boolean(db) };
  const rows = await db
    .select()
    .from(schema.agendaPicks)
    .where(
      inArray(
        schema.agendaPicks.ideaId,
        base.map((i) => i.id),
      ),
    );
  const byId = new Map(rows.map((r) => [r.ideaId, r]));
  const dias = new Set(diasDe(semana));
  return {
    db: true,
    ideas: base.map((i) => {
      const r = byId.get(i.id);
      if (!r) return i;
      return {
        ...i,
        dia: dias.has(r.dia) ? r.dia : i.dia,
        estado: r.estado,
        hecho: r.hecho,
        orden: r.orden || i.orden,
      };
    }),
  };
}

export interface PickInput {
  ideaId: string;
  canal: string;
  dia: string;
  estado: AgendaEstado;
  hecho: boolean;
}

export async function guardarPick(p: PickInput): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  await db
    .insert(schema.agendaPicks)
    .values({ ...p, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: schema.agendaPicks.ideaId,
      set: {
        canal: p.canal,
        dia: p.dia,
        estado: p.estado,
        hecho: p.hecho,
        updatedAt: sql`now()`,
      },
    });
  return true;
}

export const esEstado = (v: unknown): v is AgendaEstado =>
  typeof v === 'string' && (agendaEstados as readonly string[]).includes(v);
