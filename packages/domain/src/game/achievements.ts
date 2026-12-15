import { today } from "../dates";
import { mockExamScore } from "../mockExams";
import { studiedTopicIds } from "../topics";
import type { AppData } from "../types";
import { weeklyStreak } from "./progress";
import { countedMinutes, reviewsOnTime } from "./xp";

export type Achievement = {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  unlocked: boolean;
};

type AchievementMetrics = {
  sessionsCount: number;
  maxLaps: number;
  totalQuestions: number;
  bestCoverage: number;
  reviewsOnTime: number;
  bestStreak: number;
  mockExamsCount: number;
  bestMockScorePercent: number;
  countedHours: number;
};

type Rule = {
  id: string;
  title: string;
  description: string;
  target: number;
  read: (metrics: AchievementMetrics) => number;
};

/** Pré-agrega todas as métricas de conquistas em uma passagem única pelos dados. */
function computeMetrics(data: AppData, date: string): AchievementMetrics {
  let totalQuestions = 0;
  for (const s of data.sessions) totalQuestions += s.questions ?? 0;

  let maxLaps = 0;
  let bestStreak = 0;
  for (const e of data.exams) {
    if (e.cycleLaps > maxLaps) maxLaps = e.cycleLaps;
    const streak = weeklyStreak(data, e.id, date).weeks;
    if (streak > bestStreak) bestStreak = streak;
  }

  // Cobertura por campanha em O(Subjects + Topics + Sessions), sem repetir `studiedTopicIds`.
  const examBySubject = new Map<string, string>();
  for (const s of data.subjects) examBySubject.set(s.id, s.examId);
  const studied = studiedTopicIds(data);
  const coverageByExam = new Map<string, { studied: number; total: number }>();
  for (const t of data.topics) {
    const examId = examBySubject.get(t.subjectId);
    if (!examId) continue;
    const entry = coverageByExam.get(examId) ?? { studied: 0, total: 0 };
    entry.total += 1;
    if (studied.has(t.id)) entry.studied += 1;
    coverageByExam.set(examId, entry);
  }
  let bestCoverage = 0;
  for (const { studied: done, total } of coverageByExam.values()) {
    if (!total) continue;
    const pct = Math.round((100 * done) / total);
    if (pct > bestCoverage) bestCoverage = pct;
  }

  let bestMockScore = 0;
  for (const m of data.mockExams) {
    const score = mockExamScore(m);
    if (score > bestMockScore) bestMockScore = score;
  }

  let totalCountedMinutes = 0;
  for (const minutes of countedMinutes(data.sessions).values()) totalCountedMinutes += minutes;

  return {
    sessionsCount: data.sessions.length,
    maxLaps,
    totalQuestions,
    bestCoverage,
    reviewsOnTime: reviewsOnTime(data),
    bestStreak,
    mockExamsCount: data.mockExams.length,
    bestMockScorePercent: Math.round(bestMockScore * 100),
    countedHours: Math.floor(totalCountedMinutes / 60),
  };
}

/** Marcos. Todos derivados: excluir a sessão que destravou um marco o tranca de novo. */
export const ACHIEVEMENTS: Rule[] = [
  {
    id: "primeiro-passo",
    title: "Primeiro passo",
    description: "Registrar a primeira sessão de estudo.",
    target: 1,
    read: (m) => m.sessionsCount,
  },
  {
    id: "primeira-volta",
    title: "Primeira volta",
    description: "Completar uma volta inteira da jornada.",
    target: 1,
    read: (m) => m.maxLaps,
  },
  {
    id: "cem-questoes",
    title: "Cem questões",
    description: "Resolver 100 questões.",
    target: 100,
    read: (m) => m.totalQuestions,
  },
  {
    id: "mil-questoes",
    title: "Mil questões",
    description: "Resolver 1.000 questões.",
    target: 1000,
    read: (m) => m.totalQuestions,
  },
  {
    id: "meio-edital",
    title: "Meio caminho",
    description: "Estudar metade dos assuntos de uma campanha.",
    target: 50,
    read: (m) => m.bestCoverage,
  },
  {
    id: "edital-completo",
    title: "Conteúdo completo",
    description: "Estudar todos os assuntos de uma campanha.",
    target: 100,
    read: (m) => m.bestCoverage,
  },
  {
    id: "revisor-em-dia",
    title: "Revisor em dia",
    description: "Fazer 10 revisões no dia do vencimento.",
    target: 10,
    read: (m) => m.reviewsOnTime,
  },
  {
    id: "quatro-semanas",
    title: "Quatro semanas na meta",
    description: "Bater a meta semanal quatro semanas seguidas.",
    target: 4,
    read: (m) => m.bestStreak,
  },
  {
    id: "chefe-derrotado",
    title: "Chefe derrotado",
    description: "Registrar o primeiro simulado.",
    target: 1,
    read: (m) => m.mockExamsCount,
  },
  {
    id: "simulado-80",
    title: "Gabarito de respeito",
    description: "Fazer 80% de acertos em um simulado.",
    target: 80,
    read: (m) => m.bestMockScorePercent,
  },
  {
    id: "cem-horas",
    title: "Cem horas",
    description: "Somar 100 horas de estudo.",
    target: 100,
    read: (m) => m.countedHours,
  },
];

export function achievements(data: AppData, date = today()): Achievement[] {
  const metrics = computeMetrics(data, date);
  return ACHIEVEMENTS.map(({ read, ...rule }) => {
    const value = read(metrics);
    return {
      ...rule,
      progress: Math.min(rule.target, value),
      unlocked: value >= rule.target,
    };
  });
}
