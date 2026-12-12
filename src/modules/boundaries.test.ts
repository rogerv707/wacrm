import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Frontera de los módulos propios:
 * 1. ningún archivo de src/modules importa Supabase;
 * 2. platform no depende de ningún módulo de dominio (whatsapp).
 *
 * El análisis es estático y deliberadamente simple: lee los especificadores
 * de import/require, no ejecuta nada.
 */

const MODULES_DIR = path.resolve(__dirname);
const IMPORT_PATTERNS = [
  /(?:from\s+|import\s*\(\s*|require\s*\(\s*)["']([^"']+)["']/g,
  /import\s+["']([^"']+)["']/g,
];

async function listSourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules") continue;
      files.push(...(await listSourceFiles(fullPath)));
    } else if (/\.(ts|tsx|mts)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

async function importsOf(file: string): Promise<string[]> {
  const source = await readFile(file, "utf8");
  const specifiers: string[] = [];
  for (const pattern of IMPORT_PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of source.matchAll(pattern)) {
      specifiers.push(match[1]);
    }
  }
  return specifiers;
}

describe("frontera de src/modules", () => {
  it("no importa Supabase en ningún módulo propio", async () => {
    const files = await listSourceFiles(MODULES_DIR);
    expect(files.length).toBeGreaterThan(0);

    const offenders: string[] = [];
    for (const file of files) {
      for (const specifier of await importsOf(file)) {
        if (/supabase/i.test(specifier)) {
          offenders.push(`${path.relative(MODULES_DIR, file)} -> ${specifier}`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it("platform no importa módulos de dominio", async () => {
    const platformFiles = await listSourceFiles(
      path.join(MODULES_DIR, "platform"),
    );

    const offenders: string[] = [];
    for (const file of platformFiles) {
      for (const specifier of await importsOf(file)) {
        if (isDomainImport(specifier)) {
          offenders.push(`${path.relative(MODULES_DIR, file)} -> ${specifier}`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });
});

function isDomainImport(specifier: string): boolean {
  if (/whatsapp|auth\//.test(specifier)) return true;
  const match = specifier.match(/(?:^|\/)modules\/([a-z0-9-]+)/);
  return Boolean(match && match[1] !== "platform");
}
