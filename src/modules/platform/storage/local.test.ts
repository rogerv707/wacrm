import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { InvalidStorageKeyError, LocalStorage } from "./local";

describe("LocalStorage", () => {
  let baseDir: string;
  let storage: LocalStorage;

  beforeEach(async () => {
    baseDir = await mkdtemp(path.join(os.tmpdir(), "plataforma-storage-"));
    storage = new LocalStorage(baseDir);
  });

  afterEach(async () => {
    await rm(baseDir, { recursive: true, force: true });
  });

  it("guarda, lee y borra un archivo", async () => {
    const data = new TextEncoder().encode("hola");
    const saved = await storage.put("mensajes/1.txt", data, "text/plain");

    expect(saved.key).toBe("mensajes/1.txt");
    expect(saved.url.startsWith("file://")).toBe(true);
    expect(new TextDecoder().decode(await storage.get(saved.key))).toBe("hola");

    await storage.delete(saved.key);
    await expect(storage.get(saved.key)).rejects.toThrow();
  });

  it("borrar dos veces no falla", async () => {
    await storage.delete("no-existe.txt");
  });

  it("rechaza rutas que salen de la raíz", async () => {
    await expect(
      storage.put("../fuera.txt", new Uint8Array([1]), "text/plain"),
    ).rejects.toThrow(InvalidStorageKeyError);
    await expect(
      storage.put("/etc/passwd", new Uint8Array([1]), "text/plain"),
    ).rejects.toThrow(InvalidStorageKeyError);
    await expect(storage.get("a/../../fuera.txt")).rejects.toThrow(
      InvalidStorageKeyError,
    );
  });

  it("exige una raíz absoluta", () => {
    expect(() => new LocalStorage("./relativa")).toThrow(/absoluta/);
  });
});
