import type { SkinId } from "./game/constants";

export const STUDY_TYPES = ["Teoria", "Prática", "Questões", "Revisão"] as const;
export type StudyType = (typeof STUDY_TYPES)[number];

export const STUDY_KINDS = ["general", "exam", "course", "certification"] as const;
export type StudyKind = (typeof STUDY_KINDS)[number];

export const SCHEDULE_BLOCK_KINDS = ["cycle", "review", "practice", "mock"] as const;
export type ScheduleBlockKind = (typeof SCHEDULE_BLOCK_KINDS)[number];

export type Exam = {
  id: string;
  name: string;
  /** Objetivo, foco ou cargo (opcional; string vazia quando omitido). */
  role: string;
  /** Instituição, banca ou plataforma (opcional). */
  board?: string;
  /** Data alvo ou da prova, AAAA-MM-DD (opcional). */
  examDate?: string;
  /** Tipo de campanha, usado para ajustar padrões de UI (simulados, questões). */
  kind?: StudyKind;
  /** Ativa ou oculta simulados ("Chefe da volta") nesta campanha. */
  mockExamsEnabled?: boolean;
  hoursPerWeek: number;
  createdAt: string;
  /** Índice do próximo bloco do ciclo. */
  cyclePosition: number;
  /** Voltas completas no ciclo. */
  cycleLaps: number;
  /**
   * Última sessão que avançou o ciclo. Excluir essa sessão devolve a jornada
   * ao bloco dela; excluir qualquer outra não mexe na posição.
   */
  lastCycleSessionId?: string;
};

/**
 * Indica se simulados ("Chefe da volta") estão ativos na campanha.
 * Ativo por padrão em provas/concursos/vestibular/certificações e campanhas legadas;
 * desativado por padrão em estudos livres (`general`) e cursos (`course`), salvo opção explícita.
 */
export function examUsesMockExams(exam: Pick<Exam, "kind" | "mockExamsEnabled">): boolean {
  if (exam.mockExamsEnabled !== undefined) return exam.mockExamsEnabled;
  return exam.kind === undefined || exam.kind === "exam" || exam.kind === "certification";
}

export type Subject = {
  id: string;
  examId: string;
  name: string;
  /** Ordem no edital, crescente. */
  position: number;
  /** Total de pontos ou proporção, quando a prova não detalha questões. */
  weight?: number;
  questions?: number;
  pointsPerQuestion?: number;
  /** Roteiro, livro, curso ou link principal de estudo desta matéria (opcional). */
  note?: string;
};

/**
 * Item do conteúdo programático. "Estudado" não é guardado: um assunto está
 * estudado quando tem ao menos uma sessão (`isTopicStudied`).
 */
export type Topic = {
  id: string;
  subjectId: string;
  parentId?: string;
  name: string;
  /** Ordem entre os irmãos (mesmo `parentId`), crescente. */
  position: number;
  /** O que estudar exatamente neste assunto, capítulos ou links (opcional). */
  note?: string;
};

export type StudySession = {
  id: string;
  examId: string;
  subjectId: string;
  topicId: string;
  /** Bloco do ciclo que originou a sessão, quando houver. */
  cycleItemId?: string;
  type: StudyType;
  minutes: number;
  date: string;
  questions?: number;
  correct?: number;
  note?: string;
};

export type Review = {
  id: string;
  examId: string;
  topicId: string;
  /** Sessão que agendou a revisão. Excluir a sessão exclui a revisão. */
  sessionId: string;
  dueDate: string;
  stage: number;
  /** Sessão de revisão que concluiu esta revisão. Excluí-la reabre a revisão. */
  completedBySessionId?: string;
  /**
   * Revisão adaptativa: a sessão de revisão que adiantou ou adiou esta data,
   * e em quantos dias. Excluir a sessão desfaz o ajuste.
   */
  shiftedBySessionId?: string;
  shiftDays?: number;
};

/** Bloco do ciclo: uma matéria e o tempo dedicado a ela. O assunto é escolhido na sessão. */
export type CycleItem = {
  id: string;
  examId: string;
  subjectId: string;
  minutes: number;
  order: number;
};

/**
 * Retrato da meta de uma semana, salvo quando a semana começa. Mantém o
 * histórico estável mesmo que a meta ou os pesos mudem depois.
 */
export type WeekTarget = {
  id: string;
  examId: string;
  /** Segunda-feira da semana, AAAA-MM-DD. */
  weekStart: string;
  totalMinutes: number;
  subjects: { subjectId: string; minutes: number }[];
};

/** Simulado: prova completa registrada, com questões e acertos por matéria. É o chefe da volta. */
export type MockExam = {
  id: string;
  examId: string;
  date: string;
  title: string;
  /** Volta da jornada em que foi feito (para o chefe da volta). */
  lap: number;
  subjects: { subjectId: string; questions: number; correct: number }[];
};

/** Bloco planejado na agenda semanal (guia opcional de time-blocking, sem punição). */
export type ScheduleBlock = {
  id: string;
  examId: string;
  /** Data local AAAA-MM-DD. */
  date: string;
  /** Minuto de início no dia (0..1425, ex.: 480 = 08:00). */
  startMinute: number;
  /** Duração planejada em minutos (15..360). */
  durationMinutes: number;
  kind: ScheduleBlockKind;
  subjectId?: string;
  topicId?: string;
  cycleItemId?: string;
  /** Rótulo curto opcional (ex.: "Revisões vencidas", "Simulado"). */
  title?: string;
  /** Observação curta opcional. */
  note?: string;
  /** Sessão que concluiu este bloco planejado; excluí-la reabre o bloco. */
  completedBySessionId?: string;
};

export type AppData = {
  version: 3;
  exams: Exam[];
  subjects: Subject[];
  topics: Topic[];
  sessions: StudySession[];
  reviews: Review[];
  cycle: CycleItem[];
  weekTargets: WeekTarget[];
  mockExams: MockExam[];
  scheduleBlocks: ScheduleBlock[];
  activeExamId: string | null;
  reviewOffsets: number[];
  /** Skin escolhida para o mascote (cosmético). */
  skin: SkinId;
  /** Ids das comemorações já vistas, para não repetir em outro aparelho. */
  seenCelebrations: string[];
};

export const emptyData = (): AppData => ({
  version: 3,
  exams: [],
  subjects: [],
  topics: [],
  sessions: [],
  reviews: [],
  cycle: [],
  weekTargets: [],
  mockExams: [],
  scheduleBlocks: [],
  activeExamId: null,
  reviewOffsets: [1, 7, 30],
  skin: "rosa",
  seenCelebrations: [],
});
