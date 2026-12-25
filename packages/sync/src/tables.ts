import { z } from "zod";
import { isDateKey, SCHEDULE_BLOCK_KINDS, SKINS, STUDY_KINDS, STUDY_TYPES, weekStartOf } from "@icle/domain";
import { SETTINGS_ID, type TableName } from "./meta";

export { collectionOf, type Row, SETTINGS_ID, settingsRow, TABLES, type TableName } from "./meta";

const id = z.string().min(1).max(64);
const text = (max = 1024) => z.string().max(max);
const date = z
  .string()
  .refine((v) => {
    if (!isDateKey(v)) return false;
    const year = Number(v.slice(0, 4));
    return year >= 1970 && year <= 2100;
  }, "data inválida (use AAAA-MM-DD)");
const count = z.number().int().min(0).max(100_000);
const optional = <T extends z.ZodType>(schema: T) => schema.optional();

const boundedOrder = z.number().int().min(-1_000_000).max(1_000_000);

/** Formato de cada linha no protocolo: o mesmo do domínio, validado. */
export const rowSchemas = {
  userSettings: z.strictObject({
    id: z.literal(SETTINGS_ID),
    activeExamId: id.nullable(),
    reviewOffsets: z
      .array(z.number().int().min(1).max(365))
      .max(6)
      .refine((arr) => new Set(arr).size === arr.length, "intervalos de revisão não podem repetir"),
    skin: z.enum(SKINS.map((s) => s.id) as [string, ...string[]]),
    seenCelebrations: z.array(z.string().max(200)).max(200),
  }),
  exams: z.strictObject({
    id,
    name: text(),
    role: text(),
    board: optional(text()),
    examDate: optional(date),
    kind: optional(z.enum(STUDY_KINDS)),
    mockExamsEnabled: optional(z.boolean()),
    hoursPerWeek: z.number().min(0).max(112),
    createdAt: date,
    cyclePosition: count,
    cycleLaps: count,
    lastCycleSessionId: optional(id),
  }),
  subjects: z.strictObject({
    id,
    examId: id,
    name: text(),
    position: boundedOrder,
    weight: optional(z.number().positive().max(100_000)),
    questions: optional(z.number().int().positive().max(100_000)),
    pointsPerQuestion: optional(z.number().positive().max(100_000)),
    note: optional(text(1000)),
  }),
  topics: z
    .strictObject({
      id,
      subjectId: id,
      parentId: optional(id),
      name: text(),
      position: z.number().int(),
      note: optional(text(1000)),
    })
    .refine((t) => t.parentId !== t.id, "assunto não pode ser pai de si mesmo"),
  cycleItems: z.strictObject({
    id,
    examId: id,
    subjectId: id,
    minutes: z.number().int().min(1).max(24 * 60),
    order: boundedOrder,
  }),
  studySessions: z
    .strictObject({
      id,
      examId: id,
      subjectId: id,
      topicId: id,
      cycleItemId: optional(id),
      type: z.enum(STUDY_TYPES),
      minutes: z.number().int().min(1).max(24 * 60),
      date,
      questions: optional(count),
      correct: optional(count),
      note: optional(text(5000)),
    })
    .refine(
      (s) => s.correct === undefined || (s.questions !== undefined && s.correct <= s.questions),
      "acertos não podem passar das questões",
    ),
  reviews: z.strictObject({
    id,
    examId: id,
    topicId: id,
    sessionId: id,
    dueDate: date,
    stage: z.number().int().min(1).max(20),
    completedBySessionId: optional(id),
    shiftedBySessionId: optional(id),
    shiftDays: optional(z.number().int().min(-365).max(365)),
  }),
  weekTargets: z.strictObject({
    id,
    examId: id,
    weekStart: date.refine((v) => weekStartOf(v) === v, "weekStart deve ser uma segunda-feira"),
    totalMinutes: z.number().int().min(0).max(112 * 60),
    subjects: z.array(z.strictObject({ subjectId: id, minutes: z.number().int().min(0).max(112 * 60) })).max(200),
  }),
  mockExams: z.strictObject({
    id,
    examId: id,
    date,
    title: text(200),
    lap: z.number().int().min(0).max(10_000),
    subjects: z
      .array(
        z
          .strictObject({
            subjectId: id,
            questions: z.number().int().min(1).max(100_000),
            correct: count,
          })
          .refine((s) => s.correct <= s.questions, "acertos não podem passar das questões"),
      )
      .min(1)
      .max(100),
  }),
  scheduleBlocks: z
    .strictObject({
      id,
      examId: id,
      date,
      startMinute: z.number().int().min(0).max(23 * 60 + 59),
      durationMinutes: z.number().int().min(15).max(360),
      kind: z.enum(SCHEDULE_BLOCK_KINDS),
      subjectId: optional(id),
      topicId: optional(id),
      cycleItemId: optional(id),
      title: optional(text(120)),
      note: optional(text(500)),
      completedBySessionId: optional(id),
    })
    .refine((b) => b.startMinute + b.durationMinutes <= 24 * 60, "bloco não pode ultrapassar a meia-noite"),
} satisfies Record<TableName, z.ZodType>;
