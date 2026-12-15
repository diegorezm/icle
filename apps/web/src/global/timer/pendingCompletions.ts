export { buildPomolotlContext, buildPomolotlUrl, type PomolotlContextInput } from "@icle/domain";

export type PendingCompletion = {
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

export type PendingCompletionGroup = {
  key: string;
  ids: string[];
  date: string;
  minutes: number;
  count: number;
  label: string | null;
  examId: string | null;
  subjectId: string | null;
  topicId: string | null;
  cycleItemId: string | null;
};

/**
 * Agrupa pendências do mesmo dia e mesmo bloco/assunto/rótulo para que
 * múltiplos pomodoros virem um único registro com 1 clique.
 */
export function groupPendingCompletions(items: PendingCompletion[]): PendingCompletionGroup[] {
  const groups = new Map<string, PendingCompletionGroup>();
  for (const item of items) {
    const identity = item.cycleItemId ?? item.topicId ?? item.label ?? "livre";
    const key = `${item.date}|${identity}`;
    const existing = groups.get(key);
    if (existing) {
      existing.ids.push(item.id);
      existing.minutes += item.minutes;
      existing.count += 1;
      existing.label ??= item.label;
      existing.examId ??= item.examId;
      existing.subjectId ??= item.subjectId;
      existing.topicId ??= item.topicId;
      existing.cycleItemId ??= item.cycleItemId;
    } else {
      groups.set(key, {
        key,
        ids: [item.id],
        date: item.date,
        minutes: item.minutes,
        count: 1,
        label: item.label,
        examId: item.examId,
        subjectId: item.subjectId,
        topicId: item.topicId,
        cycleItemId: item.cycleItemId,
      });
    }
  }
  return Array.from(groups.values());
}
