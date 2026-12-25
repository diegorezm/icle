import { addDays, today } from "./dates";
import { isReviewDone } from "./reviews";
import { type AppData, examUsesMockExams, type StudySession, type StudyType, type Topic } from "./types";

/** Ids dos assuntos com ao menos uma sessão. */
export function studiedTopicIds(data: AppData): Set<string> {
  return new Set(data.sessions.map((session) => session.topicId));
}

export function isTopicStudied(data: AppData, topicId: string): boolean {
  return data.sessions.some((session) => session.topicId === topicId);
}

const byPosition = (a: { position: number; id: string }, b: { position: number; id: string }) =>
  a.position - b.position || a.id.localeCompare(b.id);

/** Matérias do concurso na ordem do edital. */
export function subjectsInOrder(data: AppData, examId: string) {
  return data.subjects.filter((s) => s.examId === examId).sort(byPosition);
}

/** Próxima posição livre em uma lista ordenada. */
export function nextPosition(items: { position: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.position + 1), 0);
}

/** Nome do assunto com os assuntos-pai, ex.: "Crase › Uso facultativo". */
export function topicPath(data: AppData, topic: Topic, byId?: ReadonlyMap<string, Topic>) {
  const lookup = byId ?? new Map(data.topics.map((item) => [item.id, item]));
  const names = [topic.name];
  const seen = new Set<string>([topic.id]);
  let parentId = topic.parentId;
  for (let depth = 0; parentId && depth < 6 && !seen.has(parentId); depth += 1) {
    seen.add(parentId);
    const parent = lookup.get(parentId);
    if (!parent) break;
    names.unshift(parent.name);
    parentId = parent.parentId;
  }
  return names.join(" › ");
}

/** Assuntos da matéria na ordem do edital: cada assunto seguido dos seus subassuntos. */
export function topicsInOrder(data: AppData, subjectId: string): Topic[] {
  const topics = data.topics.filter((t) => t.subjectId === subjectId).sort(byPosition);
  const ids = new Set(topics.map((t) => t.id));
  const children = new Map<string, Topic[]>();
  const roots: Topic[] = [];
  for (const topic of topics) {
    if (!topic.parentId || !ids.has(topic.parentId)) {
      roots.push(topic);
    } else {
      const list = children.get(topic.parentId) ?? [];
      list.push(topic);
      children.set(topic.parentId, list);
    }
  }
  const result: Topic[] = [];
  const visited = new Set<string>();
  const visit = (list: Topic[], depth: number) => {
    if (depth > 6) return;
    for (const topic of list) {
      if (visited.has(topic.id)) continue;
      visited.add(topic.id);
      result.push(topic);
      const sub = children.get(topic.id);
      if (sub) visit(sub, depth + 1);
    }
  };
  visit(roots, 0);
  // Garante que nós presos em ciclos de parentId não sumam da lista.
  for (const topic of topics) {
    if (!visited.has(topic.id)) visit([topic], 0);
  }
  return result;
}

/**
 * Sugere o assunto para um bloco do ciclo: o primeiro assunto ainda não
 * estudado (preferindo os mais específicos, sem subassuntos) ou, quando o
 * edital da matéria já foi coberto, o assunto estudado há mais tempo.
 */
export function suggestNextTopic(
  data: AppData,
  subjectId: string,
): Topic | undefined {
  const topics = topicsInOrder(data, subjectId);
  const studied = studiedTopicIds(data);
  const parents = new Set(topics.map((t) => t.parentId).filter(Boolean));
  const leaves = topics.filter((t) => !parents.has(t.id));
  const pending =
    leaves.find((t) => !studied.has(t.id)) || topics.find((t) => !studied.has(t.id));
  if (pending) return pending;
  const lastStudied = new Map<string, string>();
  for (const session of data.sessions) {
    if (session.subjectId !== subjectId) continue;
    const previous = lastStudied.get(session.topicId);
    if (!previous || session.date > previous)
      lastStudied.set(session.topicId, session.date);
  }
  return [...leaves].sort((a, b) =>
    (lastStudied.get(a.id) || "").localeCompare(lastStudied.get(b.id) || ""),
  )[0];
}

export type StudyActionSuggestion = {
  type: StudyType;
  reason: string;
  dueReview: boolean;
  lastTopicSession?: StudySession;
  lastSubjectSession?: StudySession;
};

const newestFirst = (a: StudySession, b: StudySession) =>
  b.date.localeCompare(a.date) || b.id.localeCompare(a.id);

/**
 * Sugere o tipo de estudo e o contexto ("onde você parou") para um assunto,
 * para eliminar a dúvida ao abrir um bloco da jornada.
 */
export function suggestStudyAction(
  data: AppData,
  examId: string,
  subjectId: string,
  topicId: string,
  date = today(),
): StudyActionSuggestion {
  const exam = data.exams.find((e) => e.id === examId);
  const subjectSessions = data.sessions
    .filter((s) => s.examId === examId && s.subjectId === subjectId)
    .sort(newestFirst);
  const topicSessions = subjectSessions.filter((s) => s.topicId === topicId);
  const lastTopicSession = topicSessions[0];
  const lastSubjectSession = subjectSessions[0];

  const dueReview = data.reviews.some(
    (r) => r.examId === examId && r.topicId === topicId && !isReviewDone(r) && r.dueDate <= date,
  );
  if (dueReview) {
    return {
      type: "Revisão",
      reason: "Revisão vencida deste assunto.",
      dueReview: true,
      lastTopicSession,
      lastSubjectSession,
    };
  }

  if (!topicSessions.length) {
    return {
      type: "Teoria",
      reason: "Primeiro contato com este assunto.",
      dueReview: false,
      lastTopicSession,
      lastSubjectSession,
    };
  }

  const windowStart = addDays(date, -42);
  let questions = 0;
  let correct = 0;
  for (const s of topicSessions) {
    if (s.date > windowStart) {
      questions += s.questions ?? 0;
      correct += s.correct ?? 0;
    }
  }
  const usesQuestions = (exam ? examUsesMockExams(exam) : true) || questions > 0;
  if (questions >= 5) {
    const accuracy = Math.round((100 * correct) / questions);
    if (accuracy < 70) {
      return {
        type: "Questões",
        reason: `Reforçar com questões (${accuracy}% de acertos recentes).`,
        dueReview: false,
        lastTopicSession,
        lastSubjectSession,
      };
    }
    return {
      type: "Questões",
      reason: `Fixar com questões (${accuracy}% de acertos).`,
      dueReview: false,
      lastTopicSession,
      lastSubjectSession,
    };
  }

  if (usesQuestions) {
    return {
      type: "Questões",
      reason: "Você já viu a teoria — hora de testar com questões.",
      dueReview: false,
      lastTopicSession,
      lastSubjectSession,
    };
  }

  return {
    type: "Prática",
    reason: "Você já teve o primeiro contato — hora de consolidar na prática.",
    dueReview: false,
    lastTopicSession,
    lastSubjectSession,
  };
}
