/**
 * Contrato del canal de mensajería. Baileys y la API oficial de Meta son
 * intercambiables porque ambos implementan esta interfaz.
 *
 * Reglas del Módulo 1:
 * - número de prueba, asistencia posventa, sin envíos masivos;
 * - `onMessage` entrega mensajes ya normalizados;
 * - la deduplicación por `externalId` es responsabilidad del repositorio.
 */

export type ChannelKind = "baileys" | "meta_cloud";

export type ChannelStatus =
  | { state: "stopped" }
  | { state: "starting" }
  | { state: "qr_required"; qr: string }
  | { state: "connected"; phone: string }
  | { state: "error"; message: string };

export type MediaKind = "image" | "audio" | "document";

export interface InboundMessage {
  /** Id del proveedor, para deduplicar. */
  externalId: string;
  /** Remitente en formato E.164. */
  from: string;
  text: string | null;
  media: { kind: MediaKind; url: string } | null;
  receivedAt: Date;
}

export interface SendTextInput {
  /** Destinatario en formato E.164. */
  to: string;
  text: string;
}

export interface SendResult {
  externalId: string;
  sentAt: Date;
}

export type Unsubscribe = () => void;

export type MessageHandler = (message: InboundMessage) => Promise<void>;

export interface MessagingChannel {
  readonly kind: ChannelKind;
  start(): Promise<void>;
  stop(): Promise<void>;
  /** Estado barato y síncrono; los cambios se empujan por SSE desde platform. */
  status(): ChannelStatus;
  sendText(input: SendTextInput): Promise<SendResult>;
  onMessage(handler: MessageHandler): Unsubscribe;
}
