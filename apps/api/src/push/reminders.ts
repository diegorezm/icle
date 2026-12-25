import { and, count, eq, exists, inArray, isNull, lte, sql } from "drizzle-orm";
import { today } from "@icle/domain";
import { createDb, pushSubscriptions, reviews, userSettings } from "@icle/db";
import { type PushSubscriptionRow, sendPushToSubscriptions } from "./send";

type ReminderEnv = Pick<Env, "DB" | "VAPID_PRIVATE_KEY" | "APP_URL">;

const CONCURRENCY = 5;
const SUB_QUERY_CHUNK = 80;

/**
 * Lembrete diário: quem tem avisos ligados e revisões vencidas no concurso
 * ativo recebe um aviso. Sem culpa e sem insistência: um por dia, no máximo.
 *
 * Usa uma única consulta agregada no D1 + pré-busca das assinaturas em lote
 * (zero N+1) e despacha os envios com concorrência limitada.
 */
export async function sendDueReviewReminders(env: ReminderEnv, date = today()): Promise<number> {
  const db = createDb(env.DB);
  const targets = await db
    .select({
      userId: reviews.userId,
      due: count(reviews.id),
    })
    .from(reviews)
    .innerJoin(
      userSettings,
      and(
        eq(userSettings.userId, reviews.userId),
        eq(userSettings.activeExamId, reviews.examId),
        isNull(userSettings.deletedAt),
      ),
    )
    .where(
      and(
        isNull(reviews.deletedAt),
        isNull(reviews.completedBySessionId),
        lte(reviews.dueDate, date),
        exists(
          db
            .select({ one: sql`1` })
            .from(pushSubscriptions)
            .where(eq(pushSubscriptions.userId, reviews.userId)),
        ),
      ),
    )
    .groupBy(reviews.userId);

  if (!targets.length) return 0;

  // Pré-busca assinaturas em lotes para evitar 1 query D1 por usuário.
  const subsByUser = new Map<string, PushSubscriptionRow[]>();
  const userIds = targets.map((t) => t.userId);
  for (let i = 0; i < userIds.length; i += SUB_QUERY_CHUNK) {
    const slice = userIds.slice(i, i + SUB_QUERY_CHUNK);
    const rows = await db
      .select({
        userId: pushSubscriptions.userId,
        endpoint: pushSubscriptions.endpoint,
        p256dh: pushSubscriptions.p256dh,
        auth: pushSubscriptions.auth,
      })
      .from(pushSubscriptions)
      .where(inArray(pushSubscriptions.userId, slice));
    for (const row of rows) {
      const list = subsByUser.get(row.userId);
      const sub = { endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth };
      if (list) list.push(sub);
      else subsByUser.set(row.userId, [sub]);
    }
  }

  let notified = 0;
  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const slice = targets.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      slice.map(async ({ userId, due }) => {
        try {
          const sent = await sendPushToSubscriptions(env, userId, subsByUser.get(userId) ?? [], {
            title: due === 1 ? "1 revisão para hoje" : `${due} revisões para hoje`,
            body: "Uma revisão rápida segura o que você já estudou.",
            url: "/revisoes",
            tag: "revisoes",
          });
          return sent > 0 ? 1 : 0;
        } catch (error) {
          console.error("Falha ao enviar lembrete de revisões", { userId, error });
          return 0;
        }
      }),
    );
    for (const n of results) notified += n;
  }
  return notified;
}
