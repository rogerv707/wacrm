# Plataforma — arquitectura aprobada (Roger, 2026-12-12)
Base: fork de wacrm con upstream vivo. Sin multitenancy. Monolito modular Next.js/TypeScript/shadcn/Postgres directo, SIN Supabase (corrección de Roger, 2026-12-12): capa de datos propia sobre Postgres (Drizzle), autenticación propia (Better Auth), almacenamiento local/S3 y tiempo real por SSE. wacrm usa Supabase en 252 archivos de src (298 contando todo el repo); se sustituye por adaptadores por módulo, empezando por los módulos nuevos, que nacen ya sin Supabase.
Módulos propios en src/modules/*; adaptadores en vez de parches al núcleo; registro de cambios al núcleo.
Módulo 1: canal WhatsApp de prueba con Baileys (número desechable), intercambiable con API oficial Meta.
Luego: programas/CMS, PWA mobile first vertical, page builder, prueba gratuita 7 días, pagos Mercado Pago/Stripe, correo/secuencias, estudio de contenido, agentes IA con aprobación de Roger.
WhatsApp solo asistencia posventa; push PWA único disparador diario; CTA vídeos a prueba gratuita.
