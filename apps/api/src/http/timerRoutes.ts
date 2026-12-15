import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import { z } from "zod";
import { createDb } from "@icle/db";
import { isDateKey, today } from "@icle/domain";
import {
  nextTimerBlock,
  resolveTimerToken,
  TIMER_TOKEN_PREFIX,
  timerCompletionsData,
  TimerError,
  timerTokensData,
  touchTimerToken,
} from "../data/timer";
import type { AppContext } from "../env";
import { requireConsent } from "../legal/routes";
import { rateLimit } from "./rateLimit";
import { requireUser } from "./session";
import { jsonBody } from "./validate";

const MAX_COMPLETION_BODY_BYTES = 16 * 1024;

const CreateTokenSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
});

const PendingStatusSchema = z.strictObject({
  ids: z.array(z.string().min(1)).min(1).max(50),
  status: z.enum(["aplicada", "descartada"]),
});

const CompletionInputSchema = z.object({
  event: z.string().max(40).optional(),
  phase: z.string().max(40).optional(),
  next_phase: z.string().max(40).nullish(),
  duration_secs: z.number().int().nonnegative().max(86_400).optional(),
  minutes: z.number().int().min(1).max(480).optional(),
  date: z.string().optional(),
  sessions_today: z.number().int().nonnegative().optional(),
  label: z.string().max(200).nullish(),
  meta: z.string().max(512).nullish(),
  source: z.string().max(40).optional(),
  idempotency_key: z.string().max(128).nullish(),
});

/**
 * Autenticação exclusiva das rotas de timer externo (`POST /api/timer/completions`
 * e `GET /api/timer/next`). Aceita token pessoal `icle_tmr_*` ou sessão normal
 * do usuário. Tokens `icle_tmr_*` não são aceitos pelo `requireUser`.
 */
const requireTimerAuth = createMiddleware<AppContext>(async (c, next) => {
  const authHeader = c.req.header("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
  const bearer = match?.[1];
  if (bearer?.startsWith(TIMER_TOKEN_PREFIX)) {
    const db = createDb(c.env.DB);
    const resolved = await resolveTimerToken(db, bearer);
    if (!resolved) {
      return c.json({ error: "Token de timer inválido ou revogado." }, 401);
    }
    c.set("userId", resolved.userId);
    c.executionCtx.waitUntil(touchTimerToken(db, resolved.id).catch(() => {}));
    await next();
    return;
  }
  return requireUser(c, async () => {
    const res = await requireConsent(c, next);
    if (res instanceof Response) c.res = res;
  });
});

const userApiLimit = rateLimit("API_LIMITER", (c) => c.get("userId"));

export const timerRoutes = new Hono<AppContext>()
  .get("/tokens", requireUser, userApiLimit, requireConsent, async (c) => {
    const tokens = await timerTokensData(createDb(c.env.DB), c.get("userId")).list();
    return c.json({ tokens });
  })
  .post(
    "/tokens",
    requireUser,
    userApiLimit,
    requireConsent,
    jsonBody(CreateTokenSchema, "Dados do token inválidos."),
    async (c) => {
      const parsed = c.req.valid("json");
      try {
        const created = await timerTokensData(createDb(c.env.DB), c.get("userId")).create(
          parsed.name ?? "Pomolotl",
        );
        return c.json(created, 201);
      } catch (error) {
        if (error instanceof TimerError) return c.json({ error: error.message }, 422);
        throw error;
      }
    },
  )
  .delete("/tokens/:id", requireUser, userApiLimit, async (c) => {
    const ok = await timerTokensData(createDb(c.env.DB), c.get("userId")).revoke(c.req.param("id"));
    return ok ? c.json({ ok: true }) : c.json({ error: "Token não encontrado." }, 404);
  })
  .get("/pending", requireUser, userApiLimit, requireConsent, async (c) => {
    const completions = await timerCompletionsData(createDb(c.env.DB), c.get("userId")).pending();
    return c.json({ completions });
  })
  .post(
    "/pending/status",
    requireUser,
    userApiLimit,
    requireConsent,
    jsonBody(PendingStatusSchema, "Status inválido."),
    async (c) => {
      const parsed = c.req.valid("json");
      const result = await timerCompletionsData(createDb(c.env.DB), c.get("userId")).markStatus(
        parsed.ids,
        parsed.status,
      );
      return c.json(result);
    },
  )
  .get("/next", requireTimerAuth, userApiLimit, async (c) => {
    const next = await nextTimerBlock(createDb(c.env.DB), c.get("userId"));
    return c.json({ next });
  })
  .post(
    "/completions",
    requireTimerAuth,
    userApiLimit,
    bodyLimit({
      maxSize: MAX_COMPLETION_BODY_BYTES,
      onError: (c) => c.json({ error: "Payload muito grande." }, 422),
    }),
    jsonBody(CompletionInputSchema, "Payload de conclusão inválido."),
    async (c) => {
      const parsed = c.req.valid("json");
      if (parsed.event !== undefined && parsed.event !== "focus_end") {
        return c.json({ ignored: true });
      }
      const minutes =
        parsed.minutes ??
        (parsed.duration_secs !== undefined
          ? Math.max(1, Math.floor(parsed.duration_secs / 60))
          : null);
      if (minutes === null || minutes < 1 || minutes > 480) {
        return c.json({ error: "Duração inválida (entre 1 e 480 minutos)." }, 422);
      }
      const date = parsed.date && isDateKey(parsed.date) ? parsed.date : today();
      const userId = c.get("userId");
      try {
        const { completion, deduplicated } = await timerCompletionsData(
          createDb(c.env.DB),
          userId,
        ).create({
          minutes,
          date,
          label: parsed.label ?? null,
          meta: parsed.meta ?? null,
          source: parsed.source ?? "external",
          idempotencyKey: parsed.idempotency_key ?? null,
        });
        if (!deduplicated) {
          c.executionCtx.waitUntil(
            c.env.USER_HUB.getByName(userId)
              .notifyTimer()
              .catch(() => {}),
          );
        }
        return c.json({ completion }, deduplicated ? 200 : 201);
      } catch (error) {
        if (error instanceof TimerError) return c.json({ error: error.message }, 422);
        throw error;
      }
    },
  );
