import {
  daysUntil,
  dueReviews,
  examProgress,
  examUsesMockExams,
  playerProfile,
  setActiveExam,
  today,
  weeklyStreak,
  weekSummary,
} from "@icle/domain";
import { useMemo } from "react";
import { useStoreActions, useStudyData } from "../store/useStore";

/**
 * Dados do jogador e do concurso ativo para o shell (viga, ficha, navegação).
 * Tudo derivado do estado local pelas funções de domínio.
 */
export function usePlayer(userName?: string | null) {
  const data = useStudyData();
  const { update } = useStoreActions();
  return useMemo(() => {
    const date = today();
    const exam = data.exams.find((e) => e.id === data.activeExamId) ?? null;
    const player = playerProfile(data, date);
    const week = exam ? weekSummary(data, exam.id) : null;
    return {
      name: userName || "Aventureiro",
      player,
      exam,
      exams: data.exams,
      usesMockExams: exam ? examUsesMockExams(exam) : true,
      examCoverage: exam ? examProgress(data, exam.id) : 0,
      daysToExam: exam?.examDate ? daysUntil(exam.examDate, date) : null,
      streak: exam ? weeklyStreak(data, exam.id, date).weeks : 0,
      week,
      questions: data.sessions.reduce((sum, s) => sum + (s.questions ?? 0), 0),
      dueReviews: exam ? dueReviews(data, exam.id, date).length : 0,
      today: date,
      selectExam: (examId: string) => update((current) => setActiveExam(current, examId)),
    };
  }, [data, userName, update]);
}

export type PlayerView = ReturnType<typeof usePlayer>;
