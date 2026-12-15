import type { StudyType } from "./types";

/**
 * Cronômetro de estudo. Guarda o instante de início e o tempo acumulado,
 * nunca um contador, para sobreviver a recarregar ou fechar o app.
 */
export type TimerState = {
  examId: string;
  subjectId: string;
  topicId: string;
  type: StudyType;
  cycleItemId?: string;
  /** Nome da matéria, para os avisos. */
  subjectName?: string;
  /** Minutos planejados (do bloco), para o aviso de fim. */
  plannedMinutes?: number;
  /** Instante (ms) em que voltou a correr; null quando pausado. */
  runningSince: number | null;
  /** Tempo acumulado nas corridas anteriores (ms). */
  accumulatedMs: number;
  /** Já avisou que o tempo planejado acabou. */
  notified?: boolean;
};

export function startTimer(
  setup: Omit<TimerState, "runningSince" | "accumulatedMs" | "notified">,
  now: number,
): TimerState {
  return { ...setup, runningSince: now, accumulatedMs: 0 };
}

export function pauseTimer(timer: TimerState, now: number): TimerState {
  if (timer.runningSince === null) return timer;
  return {
    ...timer,
    runningSince: null,
    accumulatedMs: timer.accumulatedMs + Math.max(0, now - timer.runningSince),
  };
}

export function resumeTimer(timer: TimerState, now: number): TimerState {
  return timer.runningSince === null ? { ...timer, runningSince: now } : timer;
}

export function elapsedMs(timer: TimerState, now: number): number {
  return timer.accumulatedMs + (timer.runningSince === null ? 0 : Math.max(0, now - timer.runningSince));
}

/** Minutos para registrar: arredonda para o minuto mais próximo, no mínimo 1. */
export function elapsedMinutes(timer: TimerState, now: number): number {
  return Math.max(1, Math.round(elapsedMs(timer, now) / 60_000));
}

/** "38:12" ou "1:05:09". */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export type PomolotlContextInput = {
  subjectName: string;
  topicName?: string | null;
  examId: string;
  subjectId: string;
  topicId?: string | null;
  cycleItemId?: string | null;
};

function sanitizeControlChars(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\r\n\0]/g, " ").trim();
}

/**
 * Monta `label` (máx. 120 chars) e `meta` (máx. 256 chars) conforme o contrato
 * compartilhado com o Pomolotl.
 */
export function buildPomolotlContext(input: PomolotlContextInput): {
  label: string;
  meta: string;
} {
  const rawLabel = input.topicName
    ? `${input.subjectName} · ${input.topicName}`
    : input.subjectName;
  const label = Array.from(sanitizeControlChars(rawLabel)).slice(0, 120).join("");

  const metaParts = [
    `exam=${sanitizeControlChars(input.examId)}`,
    `subject=${sanitizeControlChars(input.subjectId)}`,
  ];
  if (input.topicId) metaParts.push(`topic=${sanitizeControlChars(input.topicId)}`);
  if (input.cycleItemId) metaParts.push(`cycle=${sanitizeControlChars(input.cycleItemId)}`);
  const meta = Array.from(metaParts.join("&")).slice(0, 256).join("");

  return { label, meta };
}

/** URL `pomolotl://start?label=...&meta=...` com percent-encoding padrão. */
export function buildPomolotlUrl(input: PomolotlContextInput): string {
  const { label, meta } = buildPomolotlContext(input);
  return `pomolotl://start?label=${encodeURIComponent(label)}&meta=${encodeURIComponent(meta)}`;
}

/** O tempo planejado acabou e ainda não houve aviso. */
export function shouldNotifyEnd(timer: TimerState, now: number): boolean {
  return Boolean(
    timer.plannedMinutes && !timer.notified && elapsedMs(timer, now) >= timer.plannedMinutes * 60_000,
  );
}
