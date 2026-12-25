import { cycleState } from "./cycle";
import { addDays, isDateKey, today } from "./dates";
import { uid } from "./ids";
import { suggestNextTopic } from "./topics";
import type { AppData, ScheduleBlock, ScheduleBlockKind } from "./types";

export const SCHEDULE_STEP_MINUTES = 15;
export const SCHEDULE_MIN_DURATION = 15;
export const SCHEDULE_MAX_DURATION = 360;
export const SCHEDULE_MAX_START = 23 * 60 + 45;

export type ScheduleBlockInput = {
  examId: string;
  date: string;
  startMinute: number;
  durationMinutes: number;
  kind: ScheduleBlockKind;
  subjectId?: string;
  topicId?: string;
  cycleItemId?: string;
  title?: string;
  note?: string;
};

export type ScheduleBlockPatch = Partial<
  Pick<
    ScheduleBlock,
    "date" | "startMinute" | "durationMinutes" | "kind" | "subjectId" | "topicId" | "cycleItemId" | "title" | "note"
  >
>;

/** Normaliza minutos de início para o intervalo [0, 1425] em múltiplos de 15. */
export function clampStartMinute(minute: number): number {
  if (!Number.isFinite(minute)) return 8 * 60;
  const snapped = Math.round(minute / SCHEDULE_STEP_MINUTES) * SCHEDULE_STEP_MINUTES;
  return Math.max(0, Math.min(SCHEDULE_MAX_START, snapped));
}

/** Normaliza duração para [15, 360] em múltiplos de 15. */
export function clampDurationMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return 45;
  const snapped = Math.round(minutes / SCHEDULE_STEP_MINUTES) * SCHEDULE_STEP_MINUTES;
  return Math.max(SCHEDULE_MIN_DURATION, Math.min(SCHEDULE_MAX_DURATION, snapped));
}

/** Formata minuto do dia (ex.: 480) como "08:00". */
export function formatStartMinute(minute: number): string {
  const safe = Math.max(0, Math.min(23 * 60 + 59, Math.round(minute)));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Converte "HH:MM" em minuto do dia, ou retorna null se inválido. */
export function parseStartMinute(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function cleanText(value: string | undefined, max: number): string | undefined {
  const trimmed = value?.trim().slice(0, max);
  return trimmed || undefined;
}

/** Blocos planejados de uma campanha em um intervalo inclusivo [fromDate, toDate]. */
export function scheduleForRange(
  data: AppData,
  examId: string,
  fromDate: string,
  toDate: string,
): ScheduleBlock[] {
  return data.scheduleBlocks
    .filter((b) => b.examId === examId && b.date >= fromDate && b.date <= toDate)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute || a.id.localeCompare(b.id));
}

function fitDurationToDay(startMinute: number, durationMinutes: number): number {
  const maxFit = Math.max(SCHEDULE_MIN_DURATION, 24 * 60 - startMinute);
  return Math.min(clampDurationMinutes(durationMinutes), maxFit);
}

/** Encaixa um novo bloco planejado na agenda. */
export function addScheduleBlock(data: AppData, input: ScheduleBlockInput): AppData {
  if (!isDateKey(input.date)) return data;
  const startMinute = clampStartMinute(input.startMinute);
  const block: ScheduleBlock = {
    id: uid(),
    examId: input.examId,
    date: input.date,
    startMinute,
    durationMinutes: fitDurationToDay(startMinute, input.durationMinutes),
    kind: input.kind,
    ...(input.subjectId ? { subjectId: input.subjectId } : {}),
    ...(input.topicId ? { topicId: input.topicId } : {}),
    ...(input.cycleItemId ? { cycleItemId: input.cycleItemId } : {}),
    ...(cleanText(input.title, 120) ? { title: cleanText(input.title, 120) } : {}),
    ...(cleanText(input.note, 500) ? { note: cleanText(input.note, 500) } : {}),
  };
  return { ...data, scheduleBlocks: [...data.scheduleBlocks, block] };
}

/** Move e/ou redimensiona um bloco planejado. */
export function moveScheduleBlock(
  data: AppData,
  blockId: string,
  target: { date: string; startMinute: number; durationMinutes?: number },
): AppData {
  if (!isDateKey(target.date)) return data;
  const exists = data.scheduleBlocks.some((b) => b.id === blockId);
  if (!exists) return data;
  return {
    ...data,
    scheduleBlocks: data.scheduleBlocks.map((b) => {
      if (b.id !== blockId) return b;
      const startMinute = clampStartMinute(target.startMinute);
      const durationMinutes = fitDurationToDay(startMinute, target.durationMinutes ?? b.durationMinutes);
      return { ...b, date: target.date, startMinute, durationMinutes };
    }),
  };
}

/** Edita campos de um bloco planejado. */
export function updateScheduleBlock(data: AppData, blockId: string, patch: ScheduleBlockPatch): AppData {
  if (patch.date !== undefined && !isDateKey(patch.date)) return data;
  const exists = data.scheduleBlocks.some((b) => b.id === blockId);
  if (!exists) return data;
  return {
    ...data,
    scheduleBlocks: data.scheduleBlocks.map((b) => {
      if (b.id !== blockId) return b;
      const next: ScheduleBlock = { ...b };
      if (patch.date !== undefined) next.date = patch.date;
      if (patch.startMinute !== undefined) next.startMinute = clampStartMinute(patch.startMinute);
      if (patch.durationMinutes !== undefined || patch.startMinute !== undefined) {
        next.durationMinutes = fitDurationToDay(next.startMinute, patch.durationMinutes ?? next.durationMinutes);
      }
      if (patch.kind !== undefined) next.kind = patch.kind;
      if ("subjectId" in patch) next.subjectId = patch.subjectId || undefined;
      if ("topicId" in patch) next.topicId = patch.topicId || undefined;
      if ("cycleItemId" in patch) next.cycleItemId = patch.cycleItemId || undefined;
      if ("title" in patch) next.title = cleanText(patch.title, 120);
      if ("note" in patch) next.note = cleanText(patch.note, 500);
      return next;
    }),
  };
}

/** Remove um bloco planejado (nunca apaga a sessão já registrada). */
export function deleteScheduleBlock(data: AppData, blockId: string): AppData {
  const next = data.scheduleBlocks.filter((b) => b.id !== blockId);
  return next.length === data.scheduleBlocks.length ? data : { ...data, scheduleBlocks: next };
}

/**
 * Substitui os blocos *não concluídos* de um intervalo [fromDate, toDate] por
 * uma nova lista. Blocos já concluídos (`completedBySessionId`) são preservados.
 */
export function replaceScheduleRange(
  data: AppData,
  examId: string,
  fromDate: string,
  toDate: string,
  inputs: Omit<ScheduleBlockInput, "examId">[],
): AppData {
  if (!isDateKey(fromDate) || !isDateKey(toDate) || fromDate > toDate) return data;
  const kept = data.scheduleBlocks.filter(
    (b) => b.examId !== examId || b.date < fromDate || b.date > toDate || Boolean(b.completedBySessionId),
  );
  const created: ScheduleBlock[] = [];
  for (const input of inputs) {
    if (!isDateKey(input.date) || input.date < fromDate || input.date > toDate) continue;
    created.push({
      id: uid(),
      examId,
      date: input.date,
      startMinute: clampStartMinute(input.startMinute),
      durationMinutes: clampDurationMinutes(input.durationMinutes),
      kind: input.kind,
      ...(input.subjectId ? { subjectId: input.subjectId } : {}),
      ...(input.topicId ? { topicId: input.topicId } : {}),
      ...(input.cycleItemId ? { cycleItemId: input.cycleItemId } : {}),
      ...(cleanText(input.title, 120) ? { title: cleanText(input.title, 120) } : {}),
      ...(cleanText(input.note, 500) ? { note: cleanText(input.note, 500) } : {}),
    });
  }
  return { ...data, scheduleBlocks: [...kept, ...created] };
}

/** Remove blocos pendentes anteriores a `beforeDate` (limpeza sem culpa). */
export function clearPastPendingSchedule(data: AppData, examId: string, beforeDate = today()): AppData {
  const next = data.scheduleBlocks.filter(
    (b) => b.examId !== examId || b.date >= beforeDate || Boolean(b.completedBySessionId),
  );
  return next.length === data.scheduleBlocks.length ? data : { ...data, scheduleBlocks: next };
}

/**
 * Copia a grade de horários da semana anterior (`fromWeekStart`) para a semana
 * destino (`toWeekStart`), pulando horários que já estejam ocupados no destino.
 */
export function copyWeekSchedule(
  data: AppData,
  examId: string,
  fromWeekStart: string,
  toWeekStart: string,
): AppData {
  if (!isDateKey(fromWeekStart) || !isDateKey(toWeekStart) || fromWeekStart === toWeekStart) return data;
  const sourceEnd = addDays(fromWeekStart, 6);
  const source = scheduleForRange(data, examId, fromWeekStart, sourceEnd);
  if (!source.length) return data;
  const destEnd = addDays(toWeekStart, 6);
  const existing = scheduleForRange(data, examId, toWeekStart, destEnd);
  const occupied = new Set(existing.map((b) => `${b.date}:${b.startMinute}`));
  const added: ScheduleBlock[] = [];
  for (const b of source) {
    const dayOffset = Math.round(
      (Date.parse(`${b.date}T12:00:00Z`) - Date.parse(`${fromWeekStart}T12:00:00Z`)) / 86_400_000,
    );
    if (dayOffset < 0 || dayOffset > 6) continue;
    const targetDate = addDays(toWeekStart, dayOffset);
    const key = `${targetDate}:${b.startMinute}`;
    if (occupied.has(key)) continue;
    occupied.add(key);
    added.push({
      id: uid(),
      examId,
      date: targetDate,
      startMinute: b.startMinute,
      durationMinutes: b.durationMinutes,
      kind: b.kind,
      ...(b.subjectId ? { subjectId: b.subjectId } : {}),
      ...(b.topicId ? { topicId: b.topicId } : {}),
      ...(b.cycleItemId ? { cycleItemId: b.cycleItemId } : {}),
      ...(b.title ? { title: b.title } : {}),
      ...(b.note ? { note: b.note } : {}),
    });
  }
  return added.length ? { ...data, scheduleBlocks: [...data.scheduleBlocks, ...added] } : data;
}

/**
 * Encaixa automaticamente os próximos blocos do ciclo nos horários sugeridos
 * dos dias restantes da semana (`>= fromDate` até `weekStart + 6`).
 */
export function autoFillWeekSchedule(
  data: AppData,
  examId: string,
  weekStart: string,
  fromDate = today(),
  slotMinutes: number[] = [8 * 60, 19 * 60],
): AppData {
  const { items, position } = cycleState(data, examId);
  if (!items.length || !isDateKey(weekStart)) return data;
  const weekEnd = addDays(weekStart, 6);
  const existing = scheduleForRange(data, examId, weekStart, weekEnd);
  const occupied = new Set(existing.map((b) => `${b.date}:${b.startMinute}`));
  const orderedCycle = [...items.slice(position), ...items.slice(0, position)];
  const added: ScheduleBlock[] = [];
  let cursor = 0;

  for (let d = 0; d < 7 && cursor < orderedCycle.length; d += 1) {
    const date = addDays(weekStart, d);
    if (date < fromDate) continue;
    for (const rawStart of slotMinutes) {
      if (cursor >= orderedCycle.length) break;
      const startMinute = clampStartMinute(rawStart);
      const key = `${date}:${startMinute}`;
      if (occupied.has(key)) continue;
      occupied.add(key);
      const item = orderedCycle[cursor];
      cursor += 1;
      const topic = suggestNextTopic(data, item.subjectId);
      added.push({
        id: uid(),
        examId,
        date,
        startMinute,
        durationMinutes: clampDurationMinutes(item.minutes),
        kind: "cycle",
        subjectId: item.subjectId,
        ...(topic ? { topicId: topic.id } : {}),
        cycleItemId: item.id,
      });
    }
  }
  return added.length ? { ...data, scheduleBlocks: [...data.scheduleBlocks, ...added] } : data;
}
