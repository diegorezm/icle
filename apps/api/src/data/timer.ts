import { and, count, desc, eq, gt, inArray, isNull } from "drizzle-orm";
import { type Db, timerCompletions, timerTokens } from "@icle/db";
import {
  buildPomolotlContext,
  buildPomolotlUrl,
  cycleState,
  suggestNextTopic,
  uid,
} from "@icle/domain";
import { loadAppData } from "./proposals";

export const TIMER_TOKEN_PREFIX = "icle_tmr_";
export const MAX_ACTIVE_TOKENS = 5;
export const MAX_PENDING_COMPLETIONS = 50;
export const COMPLETION_TTL_MS = 7 * 86_400_000;

export class TimerError extends Error {}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function generateRawToken(): string {
  const random = crypto.getRandomValues(new Uint8Array(32));
  return `${TIMER_TOKEN_PREFIX}${toBase64Url(random)}`;
}

export async function resolveTimerToken(
  db: Db,
  rawToken: string,
): Promise<{ id: string; userId: string } | null> {
  if (!rawToken.startsWith(TIMER_TOKEN_PREFIX)) return null;
  const tokenHash = await sha256Hex(rawToken);
  const [row] = await db
    .select({ id: timerTokens.id, userId: timerTokens.userId })
    .from(timerTokens)
    .where(and(eq(timerTokens.tokenHash, tokenHash), isNull(timerTokens.revokedAt)))
    .limit(1);
  return row ?? null;
}

export async function touchTimerToken(db: Db, tokenId: string, now = Date.now()): Promise<void> {
  await db.update(timerTokens).set({ lastUsedAt: now }).where(eq(timerTokens.id, tokenId));
}

export type TimerTokenItem = {
  id: string;
  name: string;
  tokenPrefix: string;
  lastUsedAt: number | null;
  createdAt: number;
};

export function timerTokensData(db: Db, userId: string) {
  return {
    async list(): Promise<TimerTokenItem[]> {
      return db
        .select({
          id: timerTokens.id,
          name: timerTokens.name,
          tokenPrefix: timerTokens.tokenPrefix,
          lastUsedAt: timerTokens.lastUsedAt,
          createdAt: timerTokens.createdAt,
        })
        .from(timerTokens)
        .where(and(eq(timerTokens.userId, userId), isNull(timerTokens.revokedAt)))
        .orderBy(desc(timerTokens.createdAt));
    },

    async create(name: string, now = Date.now()): Promise<{ token: string; item: TimerTokenItem }> {
      const [{ value: activeCount }] = await db
        .select({ value: count() })
        .from(timerTokens)
        .where(and(eq(timerTokens.userId, userId), isNull(timerTokens.revokedAt)));
      if (activeCount >= MAX_ACTIVE_TOKENS) {
        throw new TimerError("Limite de 5 tokens ativos atingido. Revogue um antes de criar outro.");
      }
      const cleanName = name.trim().slice(0, 60) || "Pomolotl";
      const rawToken = generateRawToken();
      const tokenHash = await sha256Hex(rawToken);
      const tokenPrefix = rawToken.slice(0, TIMER_TOKEN_PREFIX.length + 4);
      const item: TimerTokenItem = {
        id: uid(),
        name: cleanName,
        tokenPrefix,
        lastUsedAt: null,
        createdAt: now,
      };
      await db.insert(timerTokens).values({
        ...item,
        userId,
        tokenHash,
        revokedAt: null,
      });
      return { token: rawToken, item };
    },

    async revoke(id: string, now = Date.now()): Promise<boolean> {
      const updated = await db
        .update(timerTokens)
        .set({ revokedAt: now })
        .where(and(eq(timerTokens.id, id), eq(timerTokens.userId, userId), isNull(timerTokens.revokedAt)))
        .returning({ id: timerTokens.id });
      return updated.length > 0;
    },
  };
}

export type TimerCompletionItem = {
  id: string;
  minutes: number;
  date: string;
  label: string | null;
  examId: string | null;
  subjectId: string | null;
  topicId: string | null;
  cycleItemId: string | null;
  source: string;
  idempotencyKey: string | null;
  status: "pendente" | "aplicada" | "descartada";
  createdAt: number;
  expiresAt: number;
};

function stripCompletionUser(
  row: typeof timerCompletions.$inferSelect,
): TimerCompletionItem {
  const { userId: _userId, ...rest } = row;
  return rest;
}

function parseMetaParams(meta: string | null | undefined): {
  exam?: string;
  subject?: string;
  topic?: string;
  cycle?: string;
} {
  if (!meta) return {};
  const params = new URLSearchParams(meta);
  return {
    exam: params.get("exam") ?? undefined,
    subject: params.get("subject") ?? undefined,
    topic: params.get("topic") ?? undefined,
    cycle: params.get("cycle") ?? undefined,
  };
}

export function timerCompletionsData(db: Db, userId: string) {
  return {
    async pending(now = Date.now()): Promise<TimerCompletionItem[]> {
      const rows = await db
        .select()
        .from(timerCompletions)
        .where(
          and(
            eq(timerCompletions.userId, userId),
            eq(timerCompletions.status, "pendente"),
            gt(timerCompletions.expiresAt, now),
          ),
        )
        .orderBy(desc(timerCompletions.createdAt))
        .limit(MAX_PENDING_COMPLETIONS);
      return rows.map(stripCompletionUser);
    },

    async create(
      input: {
        minutes: number;
        date: string;
        label?: string | null;
        meta?: string | null;
        source?: string;
        idempotencyKey?: string | null;
      },
      now = Date.now(),
    ): Promise<{ completion: TimerCompletionItem; deduplicated: boolean }> {
      const idempotencyKey = input.idempotencyKey?.trim().slice(0, 128) || null;
      if (idempotencyKey) {
        const [existing] = await db
          .select()
          .from(timerCompletions)
          .where(
            and(
              eq(timerCompletions.userId, userId),
              eq(timerCompletions.idempotencyKey, idempotencyKey),
            ),
          )
          .limit(1);
        if (existing) {
          return { completion: stripCompletionUser(existing), deduplicated: true };
        }
      }

      const [{ value: pendingCount }] = await db
        .select({ value: count() })
        .from(timerCompletions)
        .where(
          and(
            eq(timerCompletions.userId, userId),
            eq(timerCompletions.status, "pendente"),
            gt(timerCompletions.expiresAt, now),
          ),
        );
      if (pendingCount >= MAX_PENDING_COMPLETIONS) {
        throw new TimerError("Muitas sessões pendentes aguardando confirmação.");
      }

      const parsed = parseMetaParams(input.meta);
      let examId: string | null = null;
      let subjectId: string | null = null;
      let topicId: string | null = null;
      let cycleItemId: string | null = null;

      if (parsed.exam || parsed.subject || parsed.topic || parsed.cycle) {
        const data = await loadAppData(db, userId);
        const exam = parsed.exam ? data.exams.find((e) => e.id === parsed.exam) : undefined;
        examId = exam?.id ?? null;
        const subject = parsed.subject
          ? data.subjects.find((s) => s.id === parsed.subject && (!examId || s.examId === examId))
          : undefined;
        subjectId = subject?.id ?? null;
        const topic = parsed.topic
          ? data.topics.find((t) => t.id === parsed.topic && (!subjectId || t.subjectId === subjectId))
          : undefined;
        topicId = topic?.id ?? null;
        const cycleItem = parsed.cycle
          ? data.cycle.find((c) => c.id === parsed.cycle && (!examId || c.examId === examId))
          : undefined;
        cycleItemId = cycleItem?.id ?? null;
      }

      const cleanLabel = input.label?.trim().slice(0, 120) || null;
      const cleanSource = input.source?.trim().slice(0, 40) || "external";
      const record: typeof timerCompletions.$inferInsert = {
        id: uid(),
        userId,
        minutes: input.minutes,
        date: input.date,
        label: cleanLabel,
        examId,
        subjectId,
        topicId,
        cycleItemId,
        source: cleanSource,
        idempotencyKey,
        status: "pendente",
        createdAt: now,
        expiresAt: now + COMPLETION_TTL_MS,
      };

      try {
        await db.insert(timerCompletions).values(record);
      } catch (error) {
        if (idempotencyKey) {
          const [existing] = await db
            .select()
            .from(timerCompletions)
            .where(
              and(
                eq(timerCompletions.userId, userId),
                eq(timerCompletions.idempotencyKey, idempotencyKey),
              ),
            )
            .limit(1);
          if (existing) {
            return { completion: stripCompletionUser(existing), deduplicated: true };
          }
        }
        throw error;
      }

      const { userId: _userId, ...completion } = record;
      return { completion: completion as TimerCompletionItem, deduplicated: false };
    },

    async markStatus(ids: string[], status: "aplicada" | "descartada"): Promise<{ updated: number }> {
      if (ids.length === 0) return { updated: 0 };
      const updated = await db
        .update(timerCompletions)
        .set({ status })
        .where(
          and(
            eq(timerCompletions.userId, userId),
            inArray(timerCompletions.id, ids),
            eq(timerCompletions.status, "pendente"),
          ),
        )
        .returning({ id: timerCompletions.id });
      return { updated: updated.length };
    },
  };
}

export async function nextTimerBlock(db: Db, userId: string) {
  const data = await loadAppData(db, userId);
  if (!data.activeExamId) return null;
  const exam = data.exams.find((e) => e.id === data.activeExamId);
  if (!exam) return null;
  const state = cycleState(data, exam.id);
  if (!state.next) return null;
  const subject = data.subjects.find((s) => s.id === state.next?.subjectId);
  if (!subject) return null;
  const topic = suggestNextTopic(data, subject.id);
  const payloadInput = {
    subjectName: subject.name,
    topicName: topic?.name ?? null,
    examId: exam.id,
    subjectId: subject.id,
    topicId: topic?.id ?? null,
    cycleItemId: state.next.id,
  };
  const { label, meta } = buildPomolotlContext(payloadInput);
  const deeplink = buildPomolotlUrl(payloadInput);
  return {
    exam: { id: exam.id, name: exam.name },
    cycleItem: { id: state.next.id, minutes: state.next.minutes },
    subject: { id: subject.id, name: subject.name },
    topic: topic ? { id: topic.id, name: topic.name } : null,
    label,
    meta,
    deeplink,
  };
}
