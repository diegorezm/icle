import { addDays, currentWeekStart, today } from "./dates";
import { studiedTopicIds, subjectsInOrder } from "./topics";
import type { AppData, StudySession, Topic } from "./types";
import { weekTargetFor } from "./weekTargets";

const accuracyOf = (questions: number, correct: number) =>
  questions ? Math.round((100 * correct) / questions) : null;

function examSubjectIds(data: AppData, examId: string) {
  return new Set(
    data.subjects.filter((s) => s.examId === examId).map((s) => s.id),
  );
}

/** Percentual de assuntos do edital já estudados. */
export function examProgress(data: AppData, examId: string) {
  const ids = examSubjectIds(data, examId);
  const topics = data.topics.filter((t) => ids.has(t.subjectId));
  const studied = studiedTopicIds(data);
  return topics.length
    ? Math.round((100 * topics.filter((t) => studied.has(t.id)).length) / topics.length)
    : 0;
}

export function subjectCoverage(data: AppData, subjectId: string) {
  const topics = data.topics.filter((t) => t.subjectId === subjectId);
  const ids = studiedTopicIds(data);
  const studied = topics.filter((t) => ids.has(t.id)).length;
  return {
    studied,
    total: topics.length,
    percent: topics.length ? Math.round((100 * studied) / topics.length) : 0,
  };
}

export type SubjectWeek = {
  subjectId: string;
  name: string;
  targetMinutes: number;
  minutes: number;
  sessions: number;
  questions: number;
  correct: number;
  accuracy: number | null;
};

export type WeekSummary = {
  weekStart: string;
  weekEnd: string;
  /** Semana em andamento (a meta ainda pode ser alcançada). */
  current: boolean;
  minutes: number;
  targetMinutes: number;
  sessions: number;
  questions: number;
  accuracy: number | null;
  cycleBlocks: number;
  days: { date: string; minutes: number }[];
  subjects: SubjectWeek[];
};

export function sessionsBetween(
  data: AppData,
  examId: string,
  start: string,
  end: string,
): StudySession[] {
  return data.sessions.filter(
    (s) => s.examId === examId && s.date >= start && s.date <= end,
  );
}

export type MonthSummary = {
  /** Primeiro dia do mês, AAAA-MM-01. */
  monthStart: string;
  /** Sessões do mês, das mais recentes para as mais antigas. */
  sessions: StudySession[];
  minutes: number;
};

/** Diário do mês: as sessões do concurso no mês de `date`, com o total de tempo. */
export function monthSummary(
  data: AppData,
  examId: string,
  date = today(),
): MonthSummary {
  const monthStart = `${date.slice(0, 7)}-01`;
  const sessions = sessionsBetween(data, examId, monthStart, `${date.slice(0, 7)}-31`).sort((a, b) =>
    a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date),
  );
  return {
    monthStart,
    sessions,
    minutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
  };
}

/**
 * Resumo do que foi estudado na semana, comparado com a meta de cada matéria.
 * A meta é o retrato salvo quando a semana começou (`weekTargetFor`).
 */
export function weekSummary(
  data: AppData,
  examId: string,
  weekStart = currentWeekStart(),
  referenceDate = today(),
): WeekSummary {
  const weekEnd = addDays(weekStart, 6);
  const sessions = sessionsBetween(data, examId, weekStart, weekEnd);
  const target = weekTargetFor(data, examId, weekStart, referenceDate);
  const targetBySubject = new Map(target.subjects.map((a) => [a.subjectId, a.minutes]));
  const minutesByDay = new Map<string, number>();
  const statsBySubject = new Map<string, { minutes: number; sessions: number; questions: number; correct: number }>();
  let totalMinutes = 0;
  let cycleBlocks = 0;
  for (const s of sessions) {
    totalMinutes += s.minutes;
    if (s.cycleItemId) cycleBlocks += 1;
    minutesByDay.set(s.date, (minutesByDay.get(s.date) ?? 0) + s.minutes);
    const entry = statsBySubject.get(s.subjectId) ?? { minutes: 0, sessions: 0, questions: 0, correct: 0 };
    entry.minutes += s.minutes;
    entry.sessions += 1;
    entry.questions += s.questions || 0;
    entry.correct += s.correct || 0;
    statsBySubject.set(s.subjectId, entry);
  }
  const subjects = subjectsInOrder(data, examId).map((subject): SubjectWeek => {
    const entry = statsBySubject.get(subject.id);
    const questions = entry?.questions ?? 0;
    const correct = entry?.correct ?? 0;
    return {
      subjectId: subject.id,
      name: subject.name,
      targetMinutes: targetBySubject.get(subject.id) || 0,
      minutes: entry?.minutes ?? 0,
      sessions: entry?.sessions ?? 0,
      questions,
      correct,
      accuracy: accuracyOf(questions, correct),
    };
  });
  const questions = subjects.reduce((sum, s) => sum + s.questions, 0);
  const correct = subjects.reduce((sum, s) => sum + s.correct, 0);
  return {
    weekStart,
    weekEnd,
    current: weekStart <= referenceDate && referenceDate <= weekEnd,
    minutes: totalMinutes,
    targetMinutes: target.totalMinutes,
    sessions: sessions.length,
    questions,
    accuracy: accuracyOf(questions, correct),
    cycleBlocks,
    days: Array.from({ length: 7 }, (_, index) => {
      const date = addDays(weekStart, index);
      return { date, minutes: minutesByDay.get(date) ?? 0 };
    }),
    subjects,
  };
}

/** Semanas mais recentes primeiro, começando pela semana informada. */
export function weekHistory(
  data: AppData,
  examId: string,
  count = 4,
  from = currentWeekStart(),
  referenceDate = today(),
): WeekSummary[] {
  return Array.from({ length: count }, (_, index) =>
    weekSummary(data, examId, addDays(from, -7 * index), referenceDate),
  );
}

/** Matérias abaixo de 75% da meta na semana. */
export function subjectsBehind(week: WeekSummary) {
  return week.subjects
    .filter((s) => s.targetMinutes > 0 && s.minutes < s.targetMinutes * 0.75)
    .sort(
      (a, b) => a.minutes / a.targetMinutes - b.minutes / b.targetMinutes,
    );
}

export type TopicPerformance = {
  topic: Topic;
  sessions: number;
  minutes: number;
  questions: number;
  accuracy: number | null;
  lastStudied?: string;
};

export function topicPerformance(
  data: AppData,
  examId: string,
): TopicPerformance[] {
  const ids = examSubjectIds(data, examId);
  const totals = new Map<string, Omit<TopicPerformance, "topic" | "accuracy"> & { correct: number }>();
  for (const session of data.sessions) {
    if (session.examId !== examId) continue;
    const current = totals.get(session.topicId) || {
      sessions: 0,
      minutes: 0,
      questions: 0,
      correct: 0,
    };
    current.sessions += 1;
    current.minutes += session.minutes;
    current.questions += session.questions || 0;
    current.correct += session.correct || 0;
    if (!current.lastStudied || session.date > current.lastStudied)
      current.lastStudied = session.date;
    totals.set(session.topicId, current);
  }
  return data.topics
    .filter((t) => ids.has(t.subjectId))
    .map((topic) => {
      const { correct, ...rest } = totals.get(topic.id) || {
        sessions: 0,
        minutes: 0,
        questions: 0,
        correct: 0,
      };
      return { topic, ...rest, accuracy: accuracyOf(rest.questions, correct) };
    });
}
