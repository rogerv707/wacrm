# Plan del Día 1 — arnés de la plataforma

Estado: propuesta para validación de Roger. No hay código de plataforma todavía.
Base: rama `plataforma/dia-1-arnes`, wacrm 0.8.0 (Next.js 16.4.6, React 19.2.4).
Regla: nada de Supabase en módulos nuevos; nada de cambios al núcleo sin entrada en `CAMBIOS-NUCLEO.md`.

## 1. Objetivo del Día 1

Dejar un arnés mínimo que permita construir el Módulo 1 (canal WhatsApp de prueba con Baileys) sin volver a discutir cimientos:

- runtime local reproducible (Node 22 + Postgres),
- esqueleto de `src/modules/` con límites claros,
- contrato de adaptadores acordado por escrito,
- variables de entorno definidas,
- criterios de hecho verificables.

Fuera de alcance del Día 1: conectar un número real de WhatsApp, autenticación funcional, migrar los 252 archivos de `src` que usan Supabase, pantallas nuevas.

## 2. Entorno

| Pieza | Valor | Estado |
|---|---|---|
| Node | v22.24.0 (requisito del repo: >=22.12.0) | instalado en `tools/node`, enlazado en `/data/.local/bin` |
| npm | 10.9.9 (coincide con `packageManager`) | verificado |
| Postgres | 17.12 en `tools/pg`, puerto 55432, base `plataforma_dev` | instalado y verificado con consulta real |
| Docker | no disponible en esta máquina | se trabaja sin Docker |

El repo se arranca con `npm ci` y `npm run dev`. Postgres se usará solo para los módulos nuevos en esta fase; el núcleo sigue leyendo Supabase hasta que se migre por adaptadores. La base se arranca y se para con `tools/pg-start.sh` y `tools/pg-stop.sh`; escucha solo en 127.0.0.1, con autenticación `trust` local.

## 3. Mapa de carpetas

Todo lo propio vive en `src/modules/`. El núcleo (`src/app`, `src/components`, `src/lib`) no se toca.

```
src/modules/
  platform/                 # cimientos compartidos por todos los módulos
    env.ts                  # validación de variables (falla al arrancar si falta algo)
    db/
      client.ts             # pool y cliente Drizzle (una sola instancia)
      schema/               # tablas propias, una por dominio
      migrations/           # SQL versionado, se aplica con drizzle-kit
    storage/
      storage.ts            # interfaz StorageAdapter
      local.ts              # implementación disco local (Día 1)
      s3.ts                 # implementación S3 (posterior)
  whatsapp/                 # Módulo 1
    channel.ts              # contrato MessagingChannel (ver abajo)
    baileys/
      adapter.ts            # implementación con Baileys
      auth-store.ts         # credenciales del número de prueba, fuera de git
    meta/
      adapter.ts            # implementación API oficial (posterior, mismo contrato)
    messages/
      repository.ts         # persistencia de mensajes entrantes/salientes
  auth/                     # Better Auth (posterior al canal)
```

Reglas de dependencia: `whatsapp` puede importar `platform`; `platform` no importa ningún módulo; los módulos no importan `@/lib/supabase` ni `@supabase/*`. Un test de frontera lo verificará.

## 4. Contrato de adaptadores

### 4.1 Canal de mensajería

`src/modules/whatsapp/channel.ts` define lo único que el resto del sistema puede usar. Baileys y Meta Cloud son intercambiables porque cumplen el mismo contrato.

```ts
export type ChannelKind = "baileys" | "meta_cloud";

export type ChannelStatus =
  | { state: "stopped" }
  | { state: "starting" }
  | { state: "qr_required"; qr: string }
  | { state: "connected"; phone: string }
  | { state: "error"; message: string };

export interface InboundMessage {
  externalId: string;          // id del proveedor, para deduplicar
  from: string;                // E.164
  text: string | null;
  media: { kind: "image" | "audio" | "document"; url: string } | null;
  receivedAt: Date;
}

export interface SendTextInput {
  to: string;                  // E.164
  text: string;
}

export interface SendResult {
  externalId: string;
  sentAt: Date;
}

export type Unsubscribe = () => void;

export interface MessagingChannel {
  readonly kind: ChannelKind;
  start(): Promise<void>;
  stop(): Promise<void>;
  status(): ChannelStatus;
  sendText(input: SendTextInput): Promise<SendResult>;
  onMessage(handler: (message: InboundMessage) => Promise<void>): Unsubscribe;
}
```

Decisiones incluidas en el contrato:

- `status()` es síncrono y barato; el estado real se empuja por SSE desde `platform`.
- `onMessage` entrega ya normalizado; la deduplicación por `externalId` es responsabilidad de `messages/repository.ts`.
- Los errores de envío se lanzan como excepción tipada; no se devuelven estados silenciosos.
- No hay envío masivo en el contrato. El Módulo 1 es un número de prueba para asistencia posventa.

### 4.2 Almacenamiento

```ts
export interface StorageAdapter {
  put(key: string, data: Uint8Array, contentType: string): Promise<{ url: string }>;
  get(key: string): Promise<Uint8Array>;
  delete(key: string): Promise<void>;
}
```

Día 1 solo `local.ts`. `s3.ts` se añade cuando haya necesidad real.

### 4.3 Base de datos

Sin ORM en el núcleo: Drizzle solo dentro de `platform/db`. Los repositorios de cada módulo reciben el cliente por parámetro, nunca lo importan de forma global, para poder probarlos con una base efímera.

## 5. Variables de entorno

Se documentan aquí y se añadirán a `.env.example` cuando exista `platform/env.ts`. Ningún secreto va al repo.

| Variable | Obligatoria | Ejemplo / nota |
|---|---|---|
| `DATABASE_URL` | sí | `postgres://openbot@127.0.0.1:55432/plataforma_dev` |
| `NODE_ENV` | sí | `development` |
| `APP_URL` | sí | `http://localhost:3000` |
| `BETTER_AUTH_SECRET` | sí (fase auth) | 32 bytes aleatorios |
| `BETTER_AUTH_URL` | sí (fase auth) | igual que `APP_URL` en local |
| `STORAGE_DRIVER` | sí | `local` o `s3` |
| `STORAGE_LOCAL_PATH` | si `local` | `./.data/uploads`, fuera de git |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_KEY`, `S3_SECRET` | si `s3` | posteriores |
| `BAILEYS_ENABLED` | sí | `true` solo en local y en el número de prueba |
| `BAILEYS_AUTH_DIR` | sí | `./.data/baileys`, fuera de git |
| `BAILEYS_TEST_PHONE` | no | E.164 del número desechable, para verificar a quién se conecta |
| `LOG_LEVEL` | no | `info` |

Reglas: `.data/` y todo lo que contenga credenciales van al `.gitignore`; `env.ts` falla al arrancar si falta una obligatoria, con mensaje que nombra la variable y no su valor.

## 6. Criterios de hecho del Día 1

1. `node -v` y `npm -v` responden en una sesión nueva (sin exportar PATH a mano).
2. Postgres local responde y `drizzle-kit` aplica la primera migración vacía o mínima sin errores.
3. `src/modules/platform` y `src/modules/whatsapp` existen con los archivos del mapa y sin imports de Supabase.
4. `MessagingChannel` y `StorageAdapter` están escritos y compilan con `npm run typecheck`.
5. Un test unitario del contrato usa un canal falso (sin red) y pasa con `npm test`.
6. Un test de frontera falla si un archivo de `src/modules` importa `@supabase/*`.
7. `npm run lint` pasa.
8. `CAMBIOS-NUCLEO.md` sigue sin entradas de código, o cada entrada nueva explica motivo, archivo y alternativa descartada.
9. La cifra de Supabase en `ARQUITECTURA.md` coincide con la real del repo (252 en `src`).
10. Nada subido a GitHub ni publicado sin validación de Roger.

## 7. Orden de trabajo propuesto

1. Instalar Postgres local y verificar conexión (hecho: binarios en `tools/pg`, puerto 55432, base `plataforma_dev`).
2. Crear `platform/env.ts`, `platform/db` y `platform/storage` con sus tests.
3. Crear `whatsapp/channel.ts` y el canal falso de test.
4. Crear el esqueleto de `whatsapp/baileys` sin conectar número todavía.
5. Revisión con Roger del contrato antes de escribir el adaptador real.

## 8. Riesgos y decisiones pendientes

- **Postgres en esta máquina**: resuelto con binarios en el espacio de trabajo (17.12, puerto 55432, solo 127.0.0.1). No depende del sistema ni de Docker.
- **Baileys y el número**: usar solo un número desechable, sin envíos masivos; el riesgo de bloqueo es del número, no del sistema. WhatsApp sigue siendo solo asistencia posventa.
- **Convivencia con Supabase**: el núcleo seguirá usándolo durante semanas. Los módulos nuevos no deben compartir conexión ni tipos con esa capa para evitar acoplamientos.
- **Next.js 16**: leer la guía local en `node_modules/next/dist/docs/` antes de escribir rutas o server actions; no asumir convenciones de versiones anteriores.
