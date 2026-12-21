import {
  dueReviews,
  performanceBySubject,
  sessionXp,
  studiedTopicIds,
  subjectsInOrder,
  subjectWeight,
  suggestNextTopic,
  suggestStudyAction,
  today,
  topicPath,
  topicsInOrder,
} from "@icle/domain";
import {
  sliceAppData,
  useActiveExamId,
  useExam,
  useExamReviews,
  useExamSessions,
  useExamSubjects,
  useExamTopics,
} from "@global/store/queries";
import { relativeDay } from "@global/utils/format";
import { extractSafeLinks } from "@global/utils/links";
import { useMemo } from "react";

/**
 * Monta o dossiê rico da matéria e do assunto vinculados a um bloco da agenda:
 * cobertura, aproveitamento, assunto sugerido, última sessão, roteiro/links e revisões pendentes.
 */
export function useBlockBriefing({
  subjectId,
  topicId,
  durationMinutes,
}: {
  subjectId?: string;
  topicId?: string;
  durationMinutes: number;
}) {
  const examId = useActiveExamId();
  const exam = useExam(examId);
  const subjects = useExamSubjects(examId);
  const topics = useExamTopics(examId);
  const sessions = useExamSessions(examId);
  const reviews = useExamReviews(examId);

  return useMemo(() => {
    const xpPreview = sessionXp({ minutes: durationMinutes, correct: 0 });
    if (!examId || !exam || !subjectId) {
      return { xpPreview, subject: null };
    }

    const data = sliceAppData({ exam, subjects, topics, sessions, reviews });
    const nowDate = today();
    const orderedSubjects = subjectsInOrder(data, examId);
    const subjectIndex = orderedSubjects.findIndex((s) => s.id === subjectId);
    const subject = orderedSubjects[subjectIndex];
    if (!subject) return { xpPreview, subject: null };

    const studied = studiedTopicIds(data);
    const topicById = new Map(data.topics.map((t) => [t.id, t]));
    const subjectTopics = topicsInOrder(data, subject.id);
    const studiedCount = subjectTopics.filter((t) => studied.has(t.id)).length;
    const coverage = subjectTopics.length ? Math.round((100 * studiedCount) / subjectTopics.length) : 0;

    const perf = performanceBySubject(data, examId).find((p) => p.subjectId === subject.id);
    const accuracy = perf?.accuracy != null ? Math.round(perf.accuracy * 100) : null;

    const explicitTopic = topicId ? subjectTopics.find((t) => t.id === topicId) : undefined;
    const suggestedTopic = suggestNextTopic(data, subject.id);
    const activeTopic = explicitTopic ?? suggestedTopic ?? subjectTopics[0];
    const isSuggestedTopic = !explicitTopic && Boolean(activeTopic);

    const suggestion = activeTopic
      ? suggestStudyAction(data, examId, subject.id, activeTopic.id, nowDate)
      : null;

    const rawLast = suggestion?.lastTopicSession ?? suggestion?.lastSubjectSession;
    const lastTopic = rawLast ? topicById.get(rawLast.topicId) : undefined;
    const lastSession = rawLast
      ? {
          isSameTopic: Boolean(suggestion?.lastTopicSession),
          when: relativeDay(rawLast.date, nowDate),
          topicName: lastTopic ? topicPath(data, lastTopic, topicById) : "",
          type: rawLast.type,
          minutes: rawLast.minutes,
          note: rawLast.note,
          accuracy:
            rawLast.questions && rawLast.questions > 0
              ? Math.round((100 * (rawLast.correct ?? 0)) / rawLast.questions)
              : undefined,
        }
      : null;

    const topicNote = activeTopic?.note ?? "";
    const subjectNote = subject.note ?? "";
    const topicLinks = extractSafeLinks(topicNote);
    const subjectLinks = extractSafeLinks(subjectNote);
    const links = [
      ...topicLinks,
      ...subjectLinks.filter((l) => !topicLinks.some((t) => t.href === l.href)),
    ];

    const subjectTopicIds = new Set(subjectTopics.map((t) => t.id));
    const subjectDueReviews = dueReviews(data, examId, nowDate)
      .filter((r) => subjectTopicIds.has(r.topicId))
      .map((r) => {
        const t = topicById.get(r.topicId);
        return {
          id: r.id,
          topicId: r.topicId,
          topicName: t ? topicPath(data, t, topicById) : "Assunto",
          stage: r.stage,
          late: r.dueDate < nowDate,
        };
      });

    return {
      xpPreview,
      subject: {
        id: subject.id,
        name: subject.name,
        index: Math.max(0, subjectIndex),
        weight: subjectWeight(subject),
        coverage,
        studiedCount,
        totalTopics: subjectTopics.length,
        totalMinutes: perf?.minutes ?? 0,
        sessionsCount: perf?.sessions ?? 0,
        questions: perf?.questions ?? 0,
        accuracy,
        topics: subjectTopics.map((t) => ({
          id: t.id,
          label: topicPath(data, t, topicById),
          studied: studied.has(t.id),
        })),
        activeTopic: activeTopic
          ? {
              id: activeTopic.id,
              label: topicPath(data, activeTopic, topicById),
              studied: studied.has(activeTopic.id),
            }
          : null,
        isSuggestedTopic,
        suggestion,
        lastSession,
        topicNote,
        subjectNote,
        links,
        dueReviews: subjectDueReviews,
      },
    };
  }, [examId, exam, subjects, topics, sessions, reviews, subjectId, topicId, durationMinutes]);
}
