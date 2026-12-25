import { buildPushHTTPRequest } from "@pushforge/builder";
import { and, eq } from "drizzle-orm";
import { createDb, pushSubscriptions } from "@icle/db";

/** O que o service worker do app mostra. */
export type PushMessage = { title: string; body: string; url?: string; tag?: string };

type PushEnv = Pick<Env, "DB" | "VAPID_PRIVATE_KEY" | "APP_URL">;

const PUSH_TIMEOUT_MS = 3_000;

export type PushSubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

/**
 * Envia um aviso para uma lista de assinaturas já carregadas (evita N+1 no cron).
 * Assinaturas que o serviço de push diz não existirem mais (404/410) são apagadas.
 */
export async function sendPushToSubscriptions(
  env: PushEnv,
  userId: string,
  subs: PushSubscriptionRow[],
  message: PushMessage,
): Promise<number> {
  if (!env.VAPID_PRIVATE_KEY || subs.length === 0) return 0;
  const db = createDb(env.DB);
  const expired: string[] = [];
  const results = await Promise.allSettled(
    subs.map(async (sub) => {
      const { endpoint, headers, body } = await buildPushHTTPRequest({
        privateJWK: env.VAPID_PRIVATE_KEY,
        subscription: { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        message: {
          payload: message,
          adminContact: env.APP_URL,
          options: { ttl: 3600, urgency: "normal", ...(message.tag ? { topic: message.tag } : {}) },
        },
      });
      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body,
        redirect: "error",
        signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
      });
      if (response.status === 404 || response.status === 410) {
        expired.push(sub.endpoint);
        return false;
      }
      return response.ok;
    }),
  );

  let sent = 0;
  for (const result of results) {
    if (result.status === "fulfilled" && result.value) sent += 1;
    else if (result.status === "rejected")
      console.error("Falha ao enviar Web Push", { userId, error: result.reason });
  }
  if (expired.length > 0) {
    await Promise.allSettled(
      expired.map((endpoint) =>
        db
          .delete(pushSubscriptions)
          .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, userId))),
      ),
    );
  }
  return sent;
}

/**
 * Envia um aviso para todos os navegadores do usuário. Assinaturas que o
 * serviço de push diz não existirem mais (404/410) são apagadas.
 */
export async function sendPush(env: PushEnv, userId: string, message: PushMessage): Promise<number> {
  if (!env.VAPID_PRIVATE_KEY) return 0;
  const db = createDb(env.DB);
  const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  return sendPushToSubscriptions(env, userId, subs, message);
}
