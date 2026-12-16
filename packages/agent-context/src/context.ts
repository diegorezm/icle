import { z } from "zod";
import {
  addDays,
  type AppData,
  cycleState,
  daysUntil,
  dueReviews,
  examProgress,
  formatStartMinute,
  SCHEDULE_BLOCK_KINDS,
  scheduleForRange,
  studiedTopicIds,
  STUDY_KINDS,
  subjectsInOrder,
  subjectWeight,
  today,
  topicPath,
  topicPerformance,
  topicsInOrder,
  weekHistory,
  weeklyAllocation,
  weekStartOf,
} from "@icle/domain";

export const STUDY_CONTEXT_VERSION = 1;

const accuracy = z
  .number()
  .nullable()
  .describe("Percentual de acertos nas questões; null sem questões registradas.");

/**
 * Retrato do estudo para agentes externos. É um contrato público e
 * versionado: usa nomes legíveis em vez de ids e traz as métricas prontas.
 * Mudanças incompatíveis exigem incrementar `version`.
 */
export const StudyContextSchema = z.object({
  version: z.literal(STUDY_CONTEXT_VERSION),
  generatedAt: z.string().describe("Data local (AAAA-MM-DD) em que o contexto foi gerado."),
  exam: z.object({
    name: z.string(),
    role: z.string(),
    board: z.string().optional(),
    examDate: z.string().optional(),
    kind: z.enum(STUDY_KINDS).optional(),
    daysUntilExam: z.number().nullable(),
    hoursPerWeek: z.number().describe("Meta de horas de estudo por semana."),
    syllabusCoverage: z.number().describe("Percentual de assuntos da campanha já estudados."),
  }),
  subjects: z.array(
    z.object({
      name: z.string(),
      weight: z.number().describe("Peso efetivo usado na distribuição do tempo."),
      questions: z.number().optional(),
      pointsPerQuestion: z.number().optional(),
      note: z.string().optional().describe("Roteiro ou material de estudo da matéria."),
      weeklyTargetMinutes: z.number(),
      coverage: z.object({ studied: z.number(), total: z.number() }),
      totalMinutes: z.number(),
      accuracy,
      topics: z
        .array(
          z.object({
            name: z.string(),
            path: z.string().describe("Assunto com seus assuntos-pai, separados por ›."),
            note: z.string().optional().describe("Roteiro, capítulos ou links deste assunto."),
            studied: z.boolean(),
            sessions: z.number(),
            accuracy,
            lastStudied: z.string().optional(),
          }),
        )
        .optional(),
    }),
  ),
  cycle: z.object({
    laps: z.number().describe("Voltas completas no ciclo."),
    lapMinutes: z.number(),
    nextBlock: z.object({ subject: z.string(), minutes: z.number() }).nullable(),
    blocks: z.array(z.object({ subject: z.string(), minutes: z.number() })),
  }),
  weeks: z
    .array(
      z.object({
        weekStart: z.string(),
        current: z.boolean(),
        minutes: z.number(),
        targetMinutes: z.number(),
        accuracy,
        cycleBlocks: z.number(),
        subjects: z.array(
          z.object({
            subject: z.string(),
            minutes: z.number(),
            targetMinutes: z.number(),
            accuracy,
          }),
        ),
      }),
    )
    .describe("Semanas mais recentes primeiro."),
  reviews: z.object({
    due: z.number(),
    topics: z.array(
      z.object({ topic: z.string(), subject: z.string(), dueDate: z.string() }),
    ),
  }),
  recentSessions: z.array(
    z.object({
      date: z.string(),
      subject: z.string(),
      topic: z.string(),
      type: z.string(),
      minutes: z.number(),
      questions: z.number().optional(),
      correct: z.number().optional(),
      note: z.string().optional(),
    }),
  ),
  schedule: z
    .object({
      weekStart: z.string().describe("Segunda-feira da semana atual (AAAA-MM-DD)."),
      blocks: z.array(
        z.object({
          id: z.string(),
          date: z.string(),
          start: z.string().describe("Horário de início HH:MM."),
          durationMinutes: z.number(),
          kind: z.enum(SCHEDULE_BLOCK_KINDS),
          subject: z.string().optional(),
          topic: z.string().optional(),
          title: z.string().optional(),
          note: z.string().optional(),
          completed: z.boolean(),
        }),
      ),
    })
    .optional()
    .describe("Blocos planejados na agenda da semana atual e da próxima (14 dias)."),
});
export type StudyContext = z.infer<typeof StudyContextSchema>;

export type StudyContextOptions = {
  weeks?: number;
  recentSessions?: number;
  includeTopics?: boolean;
  date?: string;
};

export function buildStudyContext(
  data: AppData,
  examId: string,
  {
    weeks = 4,
    recentSessions = 15,
    includeTopics = true,
    date = today(),
  }: StudyContextOptions = {},
): StudyContext {
  const exam = data.exams.find((item) => item.id === examId);
  if (!exam) throw new Error("Campanha não encontrada.");
  const subjects = subjectsInOrder(data, examId);
  const studied = studiedTopicIds(data);
  const subjectById = new Map(data.subjects.map((item) => [item.id, item]));
  const topicById = new Map(data.topics.map((item) => [item.id, item]));
  const subjectName = (id: string) => subjectById.get(id)?.name || "Matéria";
  const topicName = (id: string) => {
    const topic = topicById.get(id);
    return topic ? topicPath(data, topic, topicById) : "Assunto";
  };
  const allocation = weeklyAllocation(data, examId, date);
  const allocationBySubject = new Map(allocation.map((item) => [item.subjectId, item.minutes]));
  const performanceByTopic = new Map(topicPerformance(data, examId).map((item) => [item.topic.id, item]));
  const cycle = cycleState(data, examId);
  const due = dueReviews(data, examId, date);
  const weekStart = weekStartOf(date);
  const history = weekHistory(data, examId, weeks, weekStart, date);
  const scheduled = scheduleForRange(data, examId, weekStart, addDays(weekStart, 13));
  const examSessions = data.sessions.filter((item) => item.examId === examId);
  const sessionTotalsBySubject = new Map<string, { minutes: number; questions: number; correct: number }>();
  for (const item of examSessions) {
    const entry = sessionTotalsBySubject.get(item.subjectId) ?? { minutes: 0, questions: 0, correct: 0 };
    entry.minutes += item.minutes;
    entry.questions += item.questions || 0;
    entry.correct += item.correct || 0;
    sessionTotalsBySubject.set(item.subjectId, entry);
  }
  const coverageBySubject = new Map<string, { studied: number; total: number }>();
  for (const topic of data.topics) {
    const entry = coverageBySubject.get(topic.subjectId) ?? { studied: 0, total: 0 };
    entry.total += 1;
    if (studied.has(topic.id)) entry.studied += 1;
    coverageBySubject.set(topic.subjectId, entry);
  }
  return {
    version: STUDY_CONTEXT_VERSION,
    generatedAt: date,
    exam: {
      name: exam.name,
      role: exam.role,
      board: exam.board || undefined,
      examDate: exam.examDate || undefined,
      kind: exam.kind,
      daysUntilExam: exam.examDate ? daysUntil(exam.examDate, date) : null,
      hoursPerWeek: exam.hoursPerWeek,
      syllabusCoverage: examProgress(data, examId),
    },
    subjects: subjects.map((subject) => {
      const totals = sessionTotalsBySubject.get(subject.id);
      const questions = totals?.questions ?? 0;
      const correct = totals?.correct ?? 0;
      const coverage = coverageBySubject.get(subject.id) ?? { studied: 0, total: 0 };
      return {
        name: subject.name,
        weight: subjectWeight(subject),
        questions: subject.questions,
        pointsPerQuestion: subject.pointsPerQuestion,
        ...(subject.note ? { note: subject.note } : {}),
        weeklyTargetMinutes: allocationBySubject.get(subject.id) || 0,
        coverage,
        totalMinutes: totals?.minutes ?? 0,
        accuracy: questions ? Math.round((100 * correct) / questions) : null,
        topics: includeTopics
          ? topicsInOrder(data, subject.id).map((topic) => {
              const row = performanceByTopic.get(topic.id);
              return {
                name: topic.name,
                path: topicPath(data, topic, topicById),
                ...(topic.note ? { note: topic.note } : {}),
                studied: studied.has(topic.id),
                sessions: row?.sessions || 0,
                accuracy: row?.accuracy ?? null,
                lastStudied: row?.lastStudied,
              };
            })
          : undefined,
      };
    }),
    cycle: {
      laps: cycle.laps,
      lapMinutes: cycle.lapMinutes,
      nextBlock: cycle.next
        ? { subject: subjectName(cycle.next.subjectId), minutes: cycle.next.minutes }
        : null,
      blocks: cycle.items.map((item) => ({
        subject: subjectName(item.subjectId),
        minutes: item.minutes,
      })),
    },
    weeks: history.map((week) => ({
      weekStart: week.weekStart,
      current: week.current,
      minutes: week.minutes,
      targetMinutes: week.targetMinutes,
      accuracy: week.accuracy,
      cycleBlocks: week.cycleBlocks,
      subjects: week.subjects.map((item) => ({
        subject: item.name,
        minutes: item.minutes,
        targetMinutes: item.targetMinutes,
        accuracy: item.accuracy,
      })),
    })),
    reviews: {
      due: due.length,
      topics: due.slice(0, 20).map((review) => {
        const topic = topicById.get(review.topicId);
        return {
          topic: topicName(review.topicId),
          subject: topic ? subjectName(topic.subjectId) : "Matéria",
          dueDate: review.dueDate,
        };
      }),
    },
    recentSessions: [...examSessions]
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
      .slice(0, recentSessions)
      .map((session) => ({
        date: session.date,
        subject: subjectName(session.subjectId),
        topic: topicName(session.topicId),
        type: session.type,
        minutes: session.minutes,
        questions: session.questions,
        correct: session.correct,
        note: session.note,
      })),
    schedule: {
      weekStart,
      blocks: scheduled.map((block) => ({
        id: block.id,
        date: block.date,
        start: formatStartMinute(block.startMinute),
        durationMinutes: block.durationMinutes,
        kind: block.kind,
        ...(block.subjectId ? { subject: subjectName(block.subjectId) } : {}),
        ...(block.topicId ? { topic: topicName(block.topicId) } : {}),
        ...(block.title ? { title: block.title } : {}),
        ...(block.note ? { note: block.note } : {}),
        completed: Boolean(block.completedBySessionId),
      })),
    },
  };
}
