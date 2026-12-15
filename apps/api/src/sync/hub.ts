import { DurableObject } from "cloudflare:workers";
import type { SyncNotice } from "@icle/sync";
import { sendPush } from "../push/send";

type BlockEnd = { userId: string; endsAt: number; subject: string };
const MAX_SOCKETS_PER_USER = 15;

/**
 * Um por usuário. Guarda os WebSockets dos aparelhos dele (com hibernação,
 * sem custo parado) e avisa todos quando a versão muda. Também guarda o
 * alarme do fim de bloco, para avisar por Web Push com a aba fechada. Só leva avisos: os
 * dados vêm sempre pelo pull, então perder a conexão não perde nada.
 */
export class UserHub extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Responde ping/pong sem acordar o Durable Object da hibernação.
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket")
      return new Response("Esperava um WebSocket.", { status: 426 });
    const existing = this.ctx.getWebSockets();
    if (existing.length >= MAX_SOCKETS_PER_USER) {
      for (const old of existing.slice(0, existing.length - MAX_SOCKETS_PER_USER + 1)) {
        try {
          old.close(1000, "Muitas conexões abertas");
        } catch {
          // Já fechado.
        }
      }
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Avisa os aparelhos conectados que há versão nova para puxar. */
  async notify(version: number): Promise<number> {
    return this.broadcast({ type: "version", version });
  }

  /** Avisa os aparelhos conectados que chegou uma conclusão de timer externo. */
  async notifyTimer(): Promise<number> {
    return this.broadcast({ type: "timer" });
  }

  private broadcast(notice: SyncNotice): number {
    const sockets = this.ctx.getWebSockets();
    const payload = JSON.stringify(notice);
    for (const socket of sockets) {
      try {
        socket.send(payload);
      } catch {
        // Conexão já fechada; o aparelho faz pull ao reconectar.
      }
    }
    return sockets.length;
  }

  /** Agenda (ou remarca) o aviso de fim de bloco. */
  async scheduleBlockEnd(userId: string, endsAt: number, subject: string): Promise<void> {
    await this.ctx.storage.put<BlockEnd>("blockEnd", { userId, endsAt, subject });
    await this.ctx.storage.setAlarm(endsAt);
  }

  async cancelBlockEnd(): Promise<void> {
    await this.ctx.storage.delete("blockEnd");
    await this.ctx.storage.deleteAlarm();
  }

  /** Encerra todas as conexões e apaga o estado ao excluir a conta. */
  async destroy(): Promise<void> {
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.close(1000, "Conta excluída");
      } catch {
        // Já fechado.
      }
    }
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  async alarm(): Promise<void> {
    const block = await this.ctx.storage.get<BlockEnd>("blockEnd");
    await this.ctx.storage.delete("blockEnd");
    if (!block) return;
    await sendPush(this.env, block.userId, {
      title: "Bloco concluído",
      body: `O tempo de ${block.subject} acabou. Registre o estudo quando quiser.`,
      url: "/estudar",
      tag: "fim-de-bloco",
    });
  }

  async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer) {
    if (message === "ping") socket.send("pong");
  }

  async webSocketClose(socket: WebSocket, code: number, reason: string) {
    // 1005 e 1006 são reservados: não podem ser enviados de volta.
    const valid = code === 1000 || (code >= 3000 && code < 5000);
    try {
      socket.close(valid ? code : 1000, valid ? reason : "");
    } catch {
      // Já fechado.
    }
  }

  async webSocketError(socket: WebSocket) {
    try {
      socket.close(1011, "Erro na conexão");
    } catch {
      // Já fechado.
    }
  }
}
