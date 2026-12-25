import {
  type AppData,
  type CycleItem,
  emptyData,
  type Exam,
  type MockExam,
  type Review,
  type ScheduleBlock,
  type StudySession,
  type Subject,
  type Topic,
  type WeekTarget,
} from "@icle/domain";
import { eq, useLiveQuery } from "@tanstack/react-db";
import { useCollections } from "./useStore";

/**
 * Leituras granulares com o TanStack DB: o componente só renderiza quando as
 * linhas que ele lê mudam, em vez de a cada alteração em qualquer tabela.
 */

const EMPTY: never[] = [];

/** Campanha ativa. */
export function useActiveExamId(): string | null {
  const { userSettings } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["userSettings"],
    query: (q) => q.from({ s: userSettings }),
  });
  return data?.[0]?.activeExamId ?? null;
}

/** Dados de uma campanha específica. */
export function useExam(examId: string | null): Exam | null {
  const { exams } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["exam", examId],
    query: (q) => (examId ? q.from({ e: exams }).where(({ e }) => eq(e.id, examId)) : null),
  });
  return (data?.[0] as Exam | undefined) ?? null;
}

/** Matérias de uma campanha. */
export function useExamSubjects(examId: string | null): Subject[] {
  const { subjects } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["examSubjects", examId],
    query: (q) => (examId ? q.from({ s: subjects }).where(({ s }) => eq(s.examId, examId)) : null),
  });
  return (data as Subject[] | undefined) ?? EMPTY;
}

/** Assuntos das matérias de uma campanha (sem puxar assuntos de outras campanhas). */
export function useExamTopics(examId: string | null): Topic[] {
  const { topics, subjects } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["examTopics", examId],
    query: (q) =>
      examId
        ? q
            .from({ t: topics })
            .innerJoin({ s: subjects }, ({ t, s }) => eq(t.subjectId, s.id))
            .where(({ s }) => eq(s.examId, examId))
            .select(({ t }) => ({
              id: t.id,
              subjectId: t.subjectId,
              parentId: t.parentId,
              name: t.name,
              note: t.note,
              position: t.position,
            }))
        : null,
  });
  return (data as Topic[] | undefined) ?? EMPTY;
}

/** Sessões de uma campanha. */
export function useExamSessions(examId: string | null): StudySession[] {
  const { studySessions } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["examSessions", examId],
    query: (q) => (examId ? q.from({ s: studySessions }).where(({ s }) => eq(s.examId, examId)) : null),
  });
  return (data as StudySession[] | undefined) ?? EMPTY;
}

/** Blocos do ciclo de uma campanha. */
export function useExamCycle(examId: string | null): CycleItem[] {
  const { cycleItems } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["examCycle", examId],
    query: (q) => (examId ? q.from({ c: cycleItems }).where(({ c }) => eq(c.examId, examId)) : null),
  });
  return (data as CycleItem[] | undefined) ?? EMPTY;
}

/** Retratos de meta semanal de uma campanha. */
export function useExamWeekTargets(examId: string | null): WeekTarget[] {
  const { weekTargets } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["examWeekTargets", examId],
    query: (q) => (examId ? q.from({ w: weekTargets }).where(({ w }) => eq(w.examId, examId)) : null),
  });
  return (data as WeekTarget[] | undefined) ?? EMPTY;
}

/** Revisões de uma campanha. */
export function useExamReviews(examId: string | null): Review[] {
  const { reviews } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["examReviews", examId],
    query: (q) => (examId ? q.from({ r: reviews }).where(({ r }) => eq(r.examId, examId)) : null),
  });
  return (data as Review[] | undefined) ?? EMPTY;
}

/** Blocos planejados na agenda semanal de uma campanha. */
export function useExamSchedule(examId: string | null): ScheduleBlock[] {
  const { scheduleBlocks } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["examSchedule", examId],
    query: (q) => (examId ? q.from({ s: scheduleBlocks }).where(({ s }) => eq(s.examId, examId)) : null),
  });
  return (data as ScheduleBlock[] | undefined) ?? EMPTY;
}

/** Simulados de uma campanha. */
export function useExamMockExams(examId: string | null): MockExam[] {
  const { mockExams } = useCollections();
  const { data } = useLiveQuery({
    queryKey: ["examMockExams", examId],
    query: (q) => (examId ? q.from({ m: mockExams }).where(({ m }) => eq(m.examId, examId)) : null),
  });
  return (data as MockExam[] | undefined) ?? EMPTY;
}

/**
 * Monta um recorte mínimo de `AppData` só com as linhas consultadas pela tela,
 * para reutilizar as funções puras do domínio sem ler tabelas irrelevantes.
 */
export function sliceAppData(slice: {
  exam?: Exam | null;
  subjects?: Subject[];
  topics?: Topic[];
  sessions?: StudySession[];
  reviews?: Review[];
  cycle?: CycleItem[];
  weekTargets?: WeekTarget[];
  scheduleBlocks?: ScheduleBlock[];
  mockExams?: MockExam[];
}): AppData {
  const base = emptyData();
  return {
    ...base,
    exams: slice.exam ? [slice.exam] : [],
    activeExamId: slice.exam?.id ?? null,
    subjects: slice.subjects ?? [],
    topics: slice.topics ?? [],
    sessions: slice.sessions ?? [],
    reviews: slice.reviews ?? [],
    cycle: slice.cycle ?? [],
    weekTargets: slice.weekTargets ?? [],
    scheduleBlocks: slice.scheduleBlocks ?? [],
    mockExams: slice.mockExams ?? [],
  };
}
