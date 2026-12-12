/**
 * Validación de entorno de la plataforma.
 *
 * Los módulos propios no leen `process.env` directamente: pasan por aquí.
 * La validación es explícita (se llama al arrancar), no al importar, para
 * que un build o un test no fallen solo por no tener la base configurada.
 */

export class EnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvError";
  }
}

export type EnvSource = Record<string, string | undefined>;

export function requireEnv(
  name: string,
  source: EnvSource = process.env,
): string {
  const value = source[name]?.trim();
  if (!value) {
    throw new EnvError(`Falta la variable de entorno obligatoria ${name}.`);
  }
  return value;
}

export function getDatabaseUrl(source: EnvSource = process.env): string {
  const url = requireEnv("DATABASE_URL", source);
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new EnvError("DATABASE_URL no es una URL válida.");
  }
  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new EnvError(
      "DATABASE_URL debe empezar por postgres:// o postgresql://.",
    );
  }
  return url;
}

export function getAppUrl(source: EnvSource = process.env): string {
  return requireEnv("APP_URL", source);
}

export type StorageDriver = "local" | "s3";

export function getStorageDriver(source: EnvSource = process.env): StorageDriver {
  const driver = requireEnv("STORAGE_DRIVER", source);
  if (driver !== "local" && driver !== "s3") {
    throw new EnvError('STORAGE_DRIVER solo admite "local" o "s3".');
  }
  return driver;
}

export function getStorageLocalPath(
  source: EnvSource = process.env,
): string {
  return requireEnv("STORAGE_LOCAL_PATH", source);
}
