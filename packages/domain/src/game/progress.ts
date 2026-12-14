import { addDays, today, weekStartOf } from "../dates";
import { studiedTopicIds } from "../topics";
import type { AppData, WeekTarget } from "../types";
import { ACCURACY_WINDOW_DAYS } from "../allocation";

/**
 * Ofensiva: semanas seguidas com a meta batida, contando para trás a partir
 * da última semana fechada. A semana atual entra quando a meta já foi batida;
 * se ainda não, ela não quebra a sequência. Faltar um dia nunca pune.
 */
export function weeklyStreak(data: AppData, examId: string, date = today()) {
  const exam = data.exams.find((e) => e.id === examId);
  const defaultTarget = Math.round((exam?.hoursPerWeek || 0) * 60);
  const minutesByWeek = new Map<string, number>();
  let first = date;
  for (const session of data.sessions) {
    if (session.examId !== examId) continue;
    if (session.date < first) first = session.date;
    const ws = weekStartOf(session.date);
    minutesByWeek.set(ws, (minutesByWeek.get(ws) ?? 0) + session.minutes);
  }
  const targetByWeek = new Map<string, WeekTarget>();
  for (const target of data.weekTargets) {
    if (target.examId !== examId) continue;
    const prev = targetByWeek.get(target.weekStart);
    if (!prev || target.id.localeCompare(prev.id) < 0) targetByWeek.set(target.weekStart, target);
  }
  const met = (weekStart: string) => {
    const targetMinutes = targetByWeek.get(weekStart)?.totalMinutes ?? defaultTarget;
    return targetMinutes > 0 && (minutesByWeek.get(weekStart) ?? 0) >= targetMinutes;
  };
  const current = weekStartOf(date);
  const currentMet = met(current);
  let streak = currentMet ? 1 : 0;
  const firstWeek = weekStartOf(first);
  for (let week = addDays(current, -7); week >= firstWeek; week = addDays(week, -7)) {
    if (!met(week)) break;
    streak += 1;
  }
  return { weeks: streak, currentWeekMet: currentMet };
}

export type SubjectLevel = {
  subjectId: string;
  /** De 1 a 5. */
  stars: number;
  coverage: number;
  /** Aproveitamento nas últimas 6 semanas, de 0 a 1; null sem questões. */
  accuracy: number | null;
};

/**
 * Nível da matéria em estrelas, de 1 a 5. Sobe com assuntos estudados
 * (60%) e acertos nas últimas 6 semanas (40%). Sem questões, vale só a
 * cobertura.
 */
export function subjectLevels(data: AppData, examId: string, date = today()): SubjectLevel[] {
  const studied = studiedTopicIds(data);
  const windowStart = addDays(date, -ACCURACY_WINDOW_DAYS);
  const topicsBySubject = new Map<string, { studied: number; total: number }>();
  for (const topic of data.topics) {
    const entry = topicsBySubject.get(topic.subjectId) ?? { studied: 0, total: 0 };
    entry.total += 1;
    if (studied.has(topic.id)) entry.studied += 1;
    topicsBySubject.set(topic.subjectId, entry);
  }
  const qaBySubject = new Map<string, { questions: number; correct: number }>();
  for (const session of data.sessions) {
    if (session.examId !== examId || session.date <= windowStart || session.date > date) continue;
    const entry = qaBySubject.get(session.subjectId) ?? { questions: 0, correct: 0 };
    entry.questions += session.questions ?? 0;
    entry.correct += session.correct ?? 0;
    qaBySubject.set(session.subjectId, entry);
  }
  return data.subjects
    .filter((s) => s.examId === examId)
    .map((subject) => {
      const counts = topicsBySubject.get(subject.id);
      const coverage = counts?.total ? counts.studied / counts.total : 0;
      const qa = qaBySubject.get(subject.id);
      const accuracy = qa?.questions ? Math.min(1, qa.correct / qa.questions) : null;
      const score = accuracy === null ? coverage : 0.6 * coverage + 0.4 * accuracy;
      return {
        subjectId: subject.id,
        stars: Math.min(5, 1 + Math.floor(score * 5)),
        coverage,
        accuracy,
      };
    });
}
