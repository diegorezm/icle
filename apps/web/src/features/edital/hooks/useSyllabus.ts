import {
  addSubject,
  addTopic,
  type ExamChange,
  moveSubject,
  moveTopic,
  performanceBySubject,
  removeExam,
  removeSubject,
  removeTopicTree,
  renameTopic,
  sessionsAffected,
  startExam,
  type StartExamInput,
  studiedTopicIds,
  subjectsInOrder,
  subjectWeight,
  topicsInOrder,
  topicTreeIds,
  updateExam,
  type SubjectChange,
  updateSubject,
  updateTopicNote,
} from "@icle/domain";
import { useStoreActions, useStudyData } from "@global/store/useStore";
import { timerStore } from "@global/timer/timerStore";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";

export type PendingDelete =
  | { kind: "exam"; id: string; name: string; sessions: number }
  | { kind: "subject"; id: string; name: string; sessions: number }
  | { kind: "topic"; id: string; name: string; sessions: number };

/** Estado e ações do Edital: dados do concurso, matérias, pesos e assuntos. */
export function useSyllabus() {
  const data = useStudyData();
  const { update } = useStoreActions();
  const navigate = useNavigate();
  const exam = data.exams.find((e) => e.id === data.activeExamId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingDelete | null>(null);

  const view = useMemo(() => {
    if (!exam) return null;
    const studied = studiedTopicIds(data);
    const perfBySubject = new Map(performanceBySubject(data, exam.id).map((p) => [p.subjectId, p]));
    const topicById = new Map(data.topics.map((t) => [t.id, t]));
    const coverageBySubject = new Map<string, { studied: number; total: number }>();
    for (const topic of data.topics) {
      const entry = coverageBySubject.get(topic.subjectId) ?? { studied: 0, total: 0 };
      entry.total += 1;
      if (studied.has(topic.id)) entry.studied += 1;
      coverageBySubject.set(topic.subjectId, entry);
    }
    const subjects = subjectsInOrder(data, exam.id).map((subject, index) => {
      const cov = coverageBySubject.get(subject.id);
      const perf = perfBySubject.get(subject.id);
      return {
        id: subject.id,
        name: subject.name,
        index,
        weight: subjectWeight(subject),
        questions: subject.questions,
        pointsPerQuestion: subject.pointsPerQuestion,
        directWeight: subject.weight,
        note: subject.note ?? "",
        coverage: cov?.total ? Math.round((100 * cov.studied) / cov.total) : 0,
        accuracy: perf?.accuracy != null ? Math.round(perf.accuracy * 100) : null,
      };
    });
    const current = subjects.find((s) => s.id === selectedId) ?? subjects[0] ?? null;
    const depth = (parentId?: string): number => {
      let d = 0;
      const seen = new Set<string>();
      for (let id = parentId; id && d < 6 && !seen.has(id); d += 1) {
        seen.add(id);
        id = topicById.get(id)?.parentId;
      }
      return d;
    };
        const topics = current
      ? topicsInOrder(data, current.id).map((topic) => ({
          id: topic.id,
          name: topic.name,
          note: topic.note ?? "",
          parentId: topic.parentId,
          depth: depth(topic.parentId),
          studied: studied.has(topic.id),
        }))
      : [];
    return { exam, subjects, current, topics };
  }, [data, exam, selectedId]);

  const askDelete = (kind: PendingDelete["kind"], id: string, name: string) => {
    const sessions =
      kind === "exam"
        ? sessionsAffected(data, { examId: id })
        : kind === "subject"
          ? sessionsAffected(data, { subjectId: id })
          : sessionsAffected(data, { topicIds: topicTreeIds(data, id) });
    setPending({ kind, id, name, sessions });
  };

  return {
    view,
    select: setSelectedId,
    saveExam: (change: ExamChange) => exam && update((d) => updateExam(d, exam.id, change)),
    addSubject: (name: string) => {
      if (!exam || !name.trim()) return;
      const next = update((d) => addSubject(d, exam.id, name));
      setSelectedId(subjectsInOrder(next, exam.id).at(-1)?.id ?? null);
    },
    saveSubject: (id: string, change: SubjectChange) => update((d) => updateSubject(d, id, change)),
    moveSubject: (id: string, direction: -1 | 1) => update((d) => moveSubject(d, id, direction)),
    addTopic: (subjectId: string, name: string, parentId?: string, note?: string) =>
      update((d) => addTopic(d, subjectId, name, parentId, note)),
    renameTopic: (id: string, name: string) => update((d) => renameTopic(d, id, name)),
    saveTopicNote: (id: string, note: string) => update((d) => updateTopicNote(d, id, note)),
    moveTopic: (id: string, direction: -1 | 1) => update((d) => moveTopic(d, id, direction)),
    pending,
    askDelete,
    cancelDelete: () => setPending(null),
    confirmDelete: async () => {
      if (!pending) return;
      const timer = timerStore.get();
      if (timer) {
        const affected =
          (pending.kind === "exam" && timer.examId === pending.id) ||
          (pending.kind === "subject" && timer.subjectId === pending.id) ||
          (pending.kind === "topic" && topicTreeIds(data, pending.id).includes(timer.topicId));
        if (affected) timerStore.set(null);
      }
      if (pending.kind === "exam") update((d) => removeExam(d, pending.id));
      if (pending.kind === "subject") update((d) => removeSubject(d, pending.id));
      if (pending.kind === "topic") update((d) => removeTopicTree(d, pending.id));
      setPending(null);
      if (pending.kind === "exam") await navigate({ to: "/" });
    },
    createExam: (input: StartExamInput) => {
      update((d) => startExam(d, input));
      setSelectedId(null);
    },
    newExam: () => navigate({ to: "/comecar" }),
  };
}

export type Syllabus = ReturnType<typeof useSyllabus>;
