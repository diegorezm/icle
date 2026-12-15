import { performanceBySubject, today } from "@icle/domain";
import {
  sliceAppData,
  useActiveExamId,
  useExamSessions,
  useExamSubjects,
  useExamTopics,
} from "@global/store/queries";
import { formatDuration, relativeDay } from "@global/utils/format";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";

/** Abaixo disto, o assunto ganha o selo "reforçar". */
const WEAK = 0.6;
/** Questões mínimas para o aproveitamento contar. */
const MIN_QUESTIONS = 5;

const percent = (value: number | null) => (value === null ? "—" : `${Math.round(value * 100)}%`);

/** Desempenho por matéria e por assunto (leituras granulares da campanha ativa). */
export function usePerformance() {
  const examId = useActiveExamId();
  const examSubjects = useExamSubjects(examId);
  const examTopics = useExamTopics(examId);
  const examSessions = useExamSessions(examId);
  const navigate = useNavigate();
  const [open, setOpen] = useState<string | null>(null);

  const subjects = useMemo(() => {
    if (!examId) return null;
    const data = sliceAppData({
      subjects: examSubjects,
      topics: examTopics,
      sessions: examSessions,
    });
    const date = today();
    return performanceBySubject(data, examId).map((s, index) => ({
      id: s.subjectId,
      name: s.name,
      index,
      time: formatDuration(s.minutes),
      sessions: s.sessions,
      questions: s.questions,
      accuracy: percent(s.accuracy),
      last: s.lastStudied ? relativeDay(s.lastStudied, date) : "nunca",
      topics: s.topics.map((t) => ({
        id: t.topicId,
        name: t.name,
        time: formatDuration(t.minutes),
        sessions: t.sessions,
        questions: t.questions,
        accuracy: percent(t.accuracy),
        weak: t.accuracy !== null && t.questions >= MIN_QUESTIONS && t.accuracy < WEAK,
        last: t.lastStudied ? relativeDay(t.lastStudied, date) : "nunca",
      })),
    }));
  }, [examId, examSubjects, examTopics, examSessions]);

  return {
    subjects,
    open,
    toggle: (id: string) => setOpen((current) => (current === id ? null : id)),
    close: () => setOpen(null),
    practice: (topicId: string) => navigate({ to: "/estudar", search: { assunto: topicId, tipo: "Questões" } }),
  };
}

export type Performance = ReturnType<typeof usePerformance>;
