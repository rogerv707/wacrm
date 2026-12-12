import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Tabla mínima de la plataforma. No sustituye a las tablas del núcleo:
 * vive en la base propia (`plataforma_dev`) y se migrará con drizzle-kit.
 */
export const platformMeta = pgTable("platform_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type PlatformMeta = typeof platformMeta.$inferSelect;
