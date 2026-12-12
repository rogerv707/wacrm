import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getDatabaseUrl } from "@/modules/platform/env";
import * as schema from "@/modules/platform/db/schema";

export type Database = NodePgDatabase<typeof schema>;

export interface DatabaseHandle {
  db: Database;
  pool: Pool;
}

/**
 * Crea una conexión independiente. Útil en tests y scripts.
 * Quien la crea, la cierra con `closeDatabaseHandle`.
 */
export function createDatabaseHandle(connectionString: string): DatabaseHandle {
  const pool = new Pool({ connectionString, max: 5 });
  const db = drizzle(pool, { schema });
  return { db, pool };
}

export async function closeDatabaseHandle(
  handle: DatabaseHandle,
): Promise<void> {
  await handle.pool.end();
}

// En desarrollo Next recarga módulos; reutilizamos la conexión en globalThis
// para no abrir un pool nuevo en cada recarga.
const globalForDb = globalThis as typeof globalThis & {
  __plataformaDb?: DatabaseHandle;
};

export function getDb(): Database {
  if (!globalForDb.__plataformaDb) {
    globalForDb.__plataformaDb = createDatabaseHandle(getDatabaseUrl());
  }
  return globalForDb.__plataformaDb.db;
}

export function getDbHandle(): DatabaseHandle {
  if (!globalForDb.__plataformaDb) {
    globalForDb.__plataformaDb = createDatabaseHandle(getDatabaseUrl());
  }
  return globalForDb.__plataformaDb;
}

export async function closeDb(): Promise<void> {
  const handle = globalForDb.__plataformaDb;
  if (!handle) return;
  delete globalForDb.__plataformaDb;
  await closeDatabaseHandle(handle);
}

export { schema };
