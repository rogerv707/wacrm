import { describe, expect, it } from "vitest";
import type {
  ChannelStatus,
  InboundMessage,
  MessageHandler,
  MessagingChannel,
  SendResult,
  Unsubscribe,
} from "./channel";

class FakeChannel implements MessagingChannel {
  readonly kind = "baileys" as const;
  private state: ChannelStatus = { state: "stopped" };
  private handlers = new Set<MessageHandler>();
  sent: { to: string; text: string }[] = [];

  async start(): Promise<void> {
    this.state = { state: "starting" };
    this.state = { state: "connected", phone: "+5491100000000" };
  }

  async stop(): Promise<void> {
    this.state = { state: "stopped" };
  }

  status(): ChannelStatus {
    return this.state;
  }

  async sendText(input: { to: string; text: string }): Promise<SendResult> {
    this.sent.push(input);
    return { externalId: `fake-${this.sent.length}`, sentAt: new Date() };
  }

  onMessage(handler: MessageHandler): Unsubscribe {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  async emit(message: InboundMessage): Promise<void> {
    for (const handler of this.handlers) {
      await handler(message);
    }
  }
}

function inbound(overrides: Partial<InboundMessage> = {}): InboundMessage {
  return {
    externalId: "wamid.1",
    from: "+5491155550000",
    text: "hola",
    media: null,
    receivedAt: new Date("2026-12-12T10:00:00Z"),
    ...overrides,
  };
}

describe("contrato MessagingChannel", () => {
  it("cambia de estado al arrancar y parar", async () => {
    const channel = new FakeChannel();
    expect(channel.status()).toEqual({ state: "stopped" });

    await channel.start();
    expect(channel.status()).toEqual({
      state: "connected",
      phone: "+5491100000000",
    });

    await channel.stop();
    expect(channel.status()).toEqual({ state: "stopped" });
  });

  it("entrega mensajes normalizados a los suscriptores", async () => {
    const channel = new FakeChannel();
    const received: InboundMessage[] = [];
    channel.onMessage(async (message) => {
      received.push(message);
    });

    await channel.emit(inbound());

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      externalId: "wamid.1",
      from: "+5491155550000",
      text: "hola",
    });
  });

  it("deja de entregar tras desuscribirse", async () => {
    const channel = new FakeChannel();
    let calls = 0;
    const unsubscribe = channel.onMessage(async () => {
      calls += 1;
    });

    await channel.emit(inbound());
    unsubscribe();
    await channel.emit(inbound({ externalId: "wamid.2" }));

    expect(calls).toBe(1);
  });

  it("envía texto y devuelve el id del proveedor", async () => {
    const channel = new FakeChannel();
    const result = await channel.sendText({
      to: "+5491155550000",
      text: "hola",
    });

    expect(result.externalId).toBe("fake-1");
    expect(result.sentAt).toBeInstanceOf(Date);
    expect(channel.sent).toEqual([
      { to: "+5491155550000", text: "hola" },
    ]);
  });
});
