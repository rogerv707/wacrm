import { describe, expect, it } from "vitest";
import {
  EnvError,
  getDatabaseUrl,
  getStorageDriver,
  requireEnv,
} from "./env";

describe("env de plataforma", () => {
  it("lee una variable presente", () => {
    expect(requireEnv("DATABASE_URL", { DATABASE_URL: " postgres://x " })).toBe(
      "postgres://x",
    );
  });

  it("falla si falta o está vacía, nombrando la variable", () => {
    expect(() => requireEnv("DATABASE_URL", {})).toThrow(EnvError);
    expect(() => requireEnv("DATABASE_URL", {})).toThrow(/DATABASE_URL/);
    expect(() => requireEnv("DATABASE_URL", { DATABASE_URL: "   " })).toThrow(
      EnvError,
    );
  });

  it("acepta postgres:// y postgresql://", () => {
    expect(
      getDatabaseUrl({ DATABASE_URL: "postgres://openbot@127.0.0.1:55432/x" }),
    ).toContain("postgres://");
    expect(
      getDatabaseUrl({ DATABASE_URL: "postgresql://openbot@127.0.0.1:55432/x" }),
    ).toContain("postgresql://");
  });

  it("rechaza URLs inválidas o de otro protocolo", () => {
    expect(() => getDatabaseUrl({ DATABASE_URL: "no-es-una-url" })).toThrow(
      /URL válida/,
    );
    expect(() => getDatabaseUrl({ DATABASE_URL: "mysql://x/y" })).toThrow(
      /postgres/,
    );
  });

  it("solo admite los drivers de almacenamiento previstos", () => {
    expect(getStorageDriver({ STORAGE_DRIVER: "local" })).toBe("local");
    expect(getStorageDriver({ STORAGE_DRIVER: "s3" })).toBe("s3");
    expect(() => getStorageDriver({ STORAGE_DRIVER: "ftp" })).toThrow(EnvError);
  });
});
