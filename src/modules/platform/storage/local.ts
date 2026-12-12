import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { PutResult, StorageAdapter } from "./storage";

export class InvalidStorageKeyError extends Error {
  constructor(key: string) {
    super(`Clave de almacenamiento inválida: ${key}`);
    this.name = "InvalidStorageKeyError";
  }
}

/**
 * Almacenamiento en disco local. La raíz debe ser absoluta y quedar fuera
 * de git (por ejemplo `.data/uploads`).
 */
export class LocalStorage implements StorageAdapter {
  private readonly baseDir: string;

  constructor(baseDir: string) {
    if (!path.isAbsolute(baseDir)) {
      throw new Error("LocalStorage necesita una ruta absoluta.");
    }
    this.baseDir = path.resolve(baseDir);
  }

  async put(
    key: string,
    data: Uint8Array,
    contentType: string,
  ): Promise<PutResult> {
    // El disco local no guarda metadatos; S3 sí los usará.
    void contentType;
    const fullPath = this.resolveKey(key);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, data);
    return { key, url: pathToFileURL(fullPath).href };
  }

  async get(key: string): Promise<Uint8Array> {
    return readFile(this.resolveKey(key));
  }

  async delete(key: string): Promise<void> {
    await rm(this.resolveKey(key), { force: true });
  }

  private resolveKey(key: string): string {
    const clean = key.replace(/\\/g, "/");
    if (
      !clean ||
      clean.startsWith("/") ||
      clean.split("/").some((part) => part === "..")
    ) {
      throw new InvalidStorageKeyError(key);
    }
    const fullPath = path.resolve(this.baseDir, clean);
    if (
      fullPath !== this.baseDir &&
      !fullPath.startsWith(this.baseDir + path.sep)
    ) {
      throw new InvalidStorageKeyError(key);
    }
    return fullPath;
  }
}
