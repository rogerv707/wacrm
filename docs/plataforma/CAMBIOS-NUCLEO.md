# Cambios al núcleo wacrm
- 2026-12-12: AGENTS.md ampliado con reglas de la plataforma (sin cambios de código).
- 2026-12-12: package.json y package-lock.json: añadidas `drizzle-orm` y `pg` (producción) y `drizzle-kit`, `@types/pg` (desarrollo). Motivo: capa de datos propia sobre Postgres para `src/modules`. No se modificó código del núcleo.
- 2026-12-12: .env.example: sección «PLATAFORMA» con DATABASE_URL, APP_URL, STORAGE_DRIVER, STORAGE_LOCAL_PATH y variables de Baileys. Ninguna es necesaria para que el núcleo arranque.
- 2026-12-12: .gitignore: añadido `/.data/` para uploads locales y credenciales de Baileys.
