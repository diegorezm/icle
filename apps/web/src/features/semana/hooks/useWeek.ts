import {
  addDays,
  currentWeekStart,
  deleteSession,
  fromDateKey,
  type SessionChange,
  sessionsBetween,
  STUDY_TYPES,
  type StudyType,
  subjectsBehind,
  subjectsInOrder,
  today,
  topicPath,
  updateSession,
  weekSummary,
} from "@icle/domain";
import {
  sliceAppData,
  useActiveExamId,
  useExam,
  useExamSessions,
  useExamSubjects,
  useExamTopics,
  useExamWeekTargets,
} from "@global/store/queries";
import { useStoreActions } from "@global/store/useStore";
import { formatDuration, formatShortDate } from "@global/utils/format";
import { useMemo, useState } from "react";

const WEEKDAY = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** Semana: estudado contra a meta salva, por dia e por matéria, e as sessões com busca e filtros. */
export function useWeek() {
  const examId = useActiveExamId();
  const exam = useExam(examId);
  const examSubjects = useExamSubjects(examId);
  const examTopics = useExamTopics(examId);
  const examSessions = useExamSessions(examId);
  const examWeekTargets = useExamWeekTargets(examId);
  const { update } = useStoreActions();
  const [weekStart, setWeekStart] = useState(currentWeekStart());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<StudyType | "">("");

  const view = useMemo(() => {
    if (!examId || !exam) return null;
    const data = sliceAppData({
      exam,
      subjects: examSubjects,
      topics: examTopics,
      sessions: examSessions,
      weekTargets: examWeekTargets,
    });
    const week = weekSummary(data, examId, weekStart);
    const behind = new Set(week.current ? [] : subjectsBehind(week).map((s) => s.subjectId));
    const order = subjectsInOrder(data, examId);
    const subjectById = new Map(order.map((s, index) => [s.id, { name: s.name, index }]));
    const topicById = new Map(data.topics.map((t) => [t.id, t]));
    const date = today();
    const maxDay = Math.max(week.targetMinutes / 7, ...week.days.map((d) => d.minutes), 1);
    const allSessions = sessionsBetween(data, examId, week.weekStart, week.weekEnd)
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
      .map((session) => {
        const topic = topicById.get(session.topicId);
        return {
          ...session,
          weekday: WEEKDAY[fromDateKey(session.date).getDay()],
          subject: subjectById.get(session.subjectId)?.name ?? "Matéria",
          topic: topic ? topicPath(data, topic, topicById) : "Assunto",
        };
      });

    const query = search.trim().toLocaleLowerCase("pt-BR");
    const sessions = allSessions.filter((s) => {
      if (subjectFilter && s.subjectId !== subjectFilter) return false;
      if (typeFilter && s.type !== typeFilter) return false;
      if (query) {
        const hay = `${s.subject} ${s.topic} ${s.note ?? ""}`.toLocaleLowerCase("pt-BR");
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return {
      label: `Semana de ${formatShortDate(week.weekStart)}`,
      studied: formatDuration(week.minutes),
      target: formatDuration(week.targetMinutes),
      percent: week.targetMinutes ? Math.round((100 * week.minutes) / week.targetMinutes) : 0,
      isCurrent: week.current,
      days: week.days.map((d) => ({
        date: d.date,
        minutes: d.minutes,
        height: Math.round((100 * d.minutes) / maxDay),
        today: d.date === date,
      })),
      subjects: week.subjects
        .filter((s) => s.targetMinutes > 0 || s.minutes > 0)
        .map((s) => ({
          id: s.subjectId,
          name: s.name,
          index: subjectById.get(s.subjectId)?.index ?? 0,
          studied: formatDuration(s.minutes),
          target: formatDuration(s.targetMinutes),
          progress: s.targetMinutes ? Math.min(1, s.minutes / s.targetMinutes) : 1,
          behind: behind.has(s.subjectId),
        })),
      allSubjects: order.map((s) => ({ id: s.id, name: s.name })),
      totalSessions: allSessions.length,
      sessions,
    };
  }, [examId, exam, examSubjects, examTopics, examSessions, examWeekTargets, weekStart, search, subjectFilter, typeFilter]);

  const hasFilters = Boolean(search.trim() || subjectFilter || typeFilter);

  return {
    view,
    previous: () => setWeekStart((w) => addDays(w, -7)),
    next: () => setWeekStart((w) => (w < currentWeekStart() ? addDays(w, 7) : w)),
    search,
    setSearch,
    subjectFilter,
    setSubjectFilter,
    typeFilter,
    setTypeFilter,
    types: STUDY_TYPES,
    hasFilters,
    clearFilters: () => {
      setSearch("");
      setSubjectFilter("");
      setTypeFilter("");
    },
    editing: view?.sessions.find((s) => s.id === editingId) ?? null,
    edit: setEditingId,
    save: (id: string, change: SessionChange) => {
      update((d) => updateSession(d, id, change));
      setEditingId(null);
    },
    deleting: view?.sessions.find((s) => s.id === deletingId) ?? null,
    askDelete: setDeletingId,
    confirmDelete: () => {
      if (deletingId) update((d) => deleteSession(d, deletingId));
      setDeletingId(null);
    },
  };
}

export type WeekScreen = ReturnType<typeof useWeek>;
