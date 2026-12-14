import { eq } from 'drizzle-orm';
import { getDb, schema } from './db';
import { decode } from '@/lib/content-engine/content-engine.schema';
import bank from '@/lib/content-engine/bank.json';
export const team = 'xapiensys';
// Los dos consumidores verifican isAdmin antes de abrir el documento.
export async function openStudio() {
  const db = getDb();
  const table = schema.contentEngine;
  const row = db ? (await db.select().from(table).where(eq(table.id, team)).limit(1))[0] : null;
  return {
    document: decode(row ? row.document : bank),
    revision: row?.revision ?? 0,
    connected: Boolean(db),
  };
}
