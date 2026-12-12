import { sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import {
  closeDatabaseHandle,
  createDatabaseHandle,
  type DatabaseHandle,
} from "./client";

/**
 * Prueba de integración real contra plataforma_dev.
 * Se salta si no hay DATABASE_URL para no romper CI sin base.
 * Ejecutar con:
 *   DATABASE_URL=postgres://openbot@127.0.0.1:55432/plataforma_dev npm test
 */
const databaseUrl = process.env.DATABASE_URL ?? "";

describe.runIf(databaseUrl !== "")("conexión Drizzle/Postgres", () => {
  let handle: DatabaseHandle | undefined;

  afterAll(async () => {
    if (handle) await closeDatabaseHandle(handle);
  });

  it("consulta la base real por la ruta de Drizzle", async () => {
    handle = createDatabaseHandle(databaseUrl);

    const result = await handle.db.execute(
      sql`select current_database() as db, 1 as ok`,
    );

    expect(result.rows[0]).toEqual({ db: "plataforma_dev", ok: 1 });
  });
});
