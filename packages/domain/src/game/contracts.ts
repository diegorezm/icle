import { addDays, today } from "../dates";
import { ACCURACY_WINDOW_DAYS } from "../allocation";
import { cycleState, getCycleItems } from "../cycle";
import { subjectsInOrder } from "../topics";
import { type AppData, examUsesMockExams } from "../types";
import { CONTRACTS, XP } from "./constants";

export type ContractKind = "block" | "reviews" | "newTopic" | "questions" | "practice";

export type Contract = {
  /** Estável no dia: `AAAA-MM-DD:tipo`. */
  id: string;
  kind: ContractKind;
  title: string;
  subjectId?: string;
  target: number;
  progress: number;
  done: boolean;
  /** XP que esse estudo costuma render, para mostrar no selo. */
  rewardXp: number;
};

/**
 * Os três contratos do dia, gerados do que o estudante mais precisa. São
 * cumpridos pelo estudo registrado no dia, nunca por clique, e calculados
 * com o estado de antes do dia para não mudarem enquanto ele estuda:
 * 1. concluir um bloco da jornada;
 * 2. fazer as revisões que já estavam vencidas, ou estudar um assunto novo;
 * 3. resolver questões na matéria mais fraca (em campanhas de prova ou com
 *    histórico de questões), ou praticar/avançar a matéria de menor cobertura.
 */
export function dailyContracts(data: AppData, examId: string, date = today()): Contract[] {
  const exam = data.exams.find((e) => e.id === examId);
  if (!exam || !getCycleItems(data, examId).length) return [];
  const before = data.sessions.filter((s) => s.examId === examId && s.date < date);
  const todays = data.sessions.filter((s) => s.examId === examId && s.date === date);
  const id = (kind: ContractKind) => `${date}:${kind}`;
  const contracts: Contract[] = [];

  // 1. Jornada.
  const blocks = todays.filter((s) => s.cycleItemId).length;
  const nextMinutes = cycleState(data, examId).next?.minutes ?? 60;
  contracts.push({
    id: id("block"),
    kind: "block",
    title: "Concluir 1 bloco da jornada",
    target: 1,
    progress: Math.min(1, blocks),
    done: blocks >= 1,
    rewardXp: nextMinutes * XP.perMinute,
  });

  // 2. Revisões vencidas no começo do dia, ou um assunto novo.
  const beforeIds = new Set(before.map((s) => s.id));
  const dueAtStart = data.reviews.filter(
    (r) =>
      r.examId === examId &&
      r.dueDate <= date &&
      !(r.completedBySessionId && beforeIds.has(r.completedBySessionId)),
  );
  const todayIds = new Set(todays.map((s) => s.id));
  if (dueAtStart.length) {
    const target = Math.min(CONTRACTS.reviews, dueAtStart.length);
    const done = dueAtStart.filter(
      (r) => r.completedBySessionId && todayIds.has(r.completedBySessionId),
    ).length;
    contracts.push({
      id: id("reviews"),
      kind: "reviews",
      title: target === 1 ? "Fazer 1 revisão vencida" : `Fazer ${target} revisões vencidas`,
      target,
      progress: Math.min(target, done),
      done: done >= target,
      rewardXp: target * XP.reviewOnTime,
    });
  } else {
    const studiedBefore = new Set(before.map((s) => s.topicId));
    const fresh = todays.some((s) => !studiedBefore.has(s.topicId) && s.type !== "Revisão");
    contracts.push({
      id: id("newTopic"),
      kind: "newTopic",
      title: "Estudar 1 assunto novo",
      target: 1,
      progress: fresh ? 1 : 0,
      done: fresh,
      rewardXp: 30 * XP.perMinute,
    });
  }

  // 3. Questões (quando faz sentido para a campanha) ou prática/avanço na matéria mais atrasada.
  const weakest = weakestSubject(data, examId, date);
  if (weakest) {
    const windowStart = addDays(date, -ACCURACY_WINDOW_DAYS);
    const hasQuestionHistory = before.some(
      (s) => s.date > windowStart && (s.questions ?? 0) > 0,
    );
    const usesQuestions = examUsesMockExams(exam) || hasQuestionHistory;
    if (usesQuestions) {
      const answered = todays
        .filter((s) => s.subjectId === weakest.id)
        .reduce((sum, s) => sum + (s.questions ?? 0), 0);
      contracts.push({
        id: id("questions"),
        kind: "questions",
        subjectId: weakest.id,
        title: `${CONTRACTS.questions} questões de ${weakest.name}`,
        target: CONTRACTS.questions,
        progress: Math.min(CONTRACTS.questions, answered),
        done: answered >= CONTRACTS.questions,
        rewardXp: Math.round(CONTRACTS.questions * 0.7) * XP.perCorrect,
      });
    } else {
      const practiced = todays.filter((s) => s.subjectId === weakest.id).length;
      contracts.push({
        id: id("practice"),
        kind: "practice",
        subjectId: weakest.id,
        title: `Praticar ou avançar em ${weakest.name}`,
        target: 1,
        progress: Math.min(1, practiced),
        done: practiced >= 1,
        rewardXp: 30 * XP.perMinute,
      });
    }
  }
  return contracts;
}

/**
 * Matéria mais fraca antes do dia: o pior aproveitamento nas últimas 6
 * semanas entre as que têm questões suficientes; sem isso, a de menor
 * cobertura do edital.
 */
export function weakestSubject(data: AppData, examId: string, date = today()) {
  const subjects = subjectsInOrder(data, examId);
  if (!subjects.length) return undefined;
  const windowStart = addDays(date, -ACCURACY_WINDOW_DAYS);
  const qaBySubject = new Map<string, { questions: number; correct: number }>();
  const studiedBefore = new Set<string>();
  for (const session of data.sessions) {
    if (session.examId !== examId || session.date >= date) continue;
    studiedBefore.add(session.topicId);
    if (session.date > windowStart) {
      const entry = qaBySubject.get(session.subjectId) ?? { questions: 0, correct: 0 };
      entry.questions += session.questions ?? 0;
      entry.correct += session.correct ?? 0;
      qaBySubject.set(session.subjectId, entry);
    }
  }
  const scored = subjects.flatMap((subject) => {
    const qa = qaBySubject.get(subject.id);
    return qa && qa.questions >= CONTRACTS.minQuestionsForAccuracy
      ? [{ subject, accuracy: qa.correct / qa.questions }]
      : [];
  });
  if (scored.length)
    return scored.reduce((worst, item) => (item.accuracy < worst.accuracy ? item : worst)).subject;
  // Cobertura antes do dia `date`, para o contrato 3 não trocar de matéria no meio do dia.
  const coverageCounts = new Map<string, { studied: number; total: number }>();
  for (const topic of data.topics) {
    const entry = coverageCounts.get(topic.subjectId) ?? { studied: 0, total: 0 };
    entry.total += 1;
    if (studiedBefore.has(topic.id)) entry.studied += 1;
    coverageCounts.set(topic.subjectId, entry);
  }
  const percentOf = (subjectId: string) => {
    const c = coverageCounts.get(subjectId);
    return c?.total ? Math.round((100 * c.studied) / c.total) : 0;
  };
  return subjects.reduce((least, subject) =>
    percentOf(subject.id) < percentOf(least.id) ? subject : least,
  );
}
