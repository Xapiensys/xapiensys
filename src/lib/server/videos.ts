/**
 * Guarda el tablero de CONTENIDO en la tabla `content_engine` (fila propia, sin migración nueva).
 * La primera vez se arma a partir del estudio V4 (fila `xapiensys` o banco inicial): nada se pierde
 * y el estudio avanzado sigue intacto.
 */
import { and, eq } from 'drizzle-orm';
import { getDb, schema } from './db';
import { boardSchema, fromEngine, normalize, type Board } from '@/lib/content/videos';
import { team } from './contentEngine';
import bank from '@/lib/content-engine/bank.json';

const ROW = 'xapiensys-videos';
const table = schema.contentEngine;

export async function openBoard(): Promise<{ board: Board; revision: number; connected: boolean }> {
  const db = getDb();
  if (!db) return { board: fromEngine(bank), revision: 0, connected: false };
  const [row] = await db.select().from(table).where(eq(table.id, ROW)).limit(1);
  if (row)
    return {
      board: normalize(boardSchema.parse(row.document)),
      revision: row.revision,
      connected: true,
    };
  const [old] = await db.select().from(table).where(eq(table.id, team)).limit(1);
  let board: Board;
  try {
    board = fromEngine(old?.document ?? bank);
  } catch {
    board = fromEngine(bank);
  }
  return { board, revision: 0, connected: true };
}

/** Concurrencia optimista: devuelve la nueva revisión o `null` si otra pestaña guardó antes. */
export async function saveBoard(
  board: Board,
  revision: number,
  db: Pick<NonNullable<ReturnType<typeof getDb>>, 'insert' | 'update'> | null = getDb(),
): Promise<number | null> {
  if (!db) throw new Error('sin base de datos');
  const values = { revision: revision + 1, document: board, updatedAt: new Date() };
  const done =
    revision === 0
      ? await db
          .insert(table)
          .values({ id: ROW, ...values })
          .onConflictDoNothing()
          .returning({ id: table.id })
      : await db
          .update(table)
          .set(values)
          .where(and(eq(table.id, ROW), eq(table.revision, revision)))
          .returning({ id: table.id });
  return done.length ? values.revision : null;
}
