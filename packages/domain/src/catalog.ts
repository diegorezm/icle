import { topicTreeIds } from "./syllabus";
import type { AppData } from "./types";

export function removeExam(data: AppData, id: string): AppData {
  const subjectIds = new Set(
    data.subjects.filter((item) => item.examId === id).map((item) => item.id),
  );
  return {
    ...data,
    exams: data.exams.filter((item) => item.id !== id),
    subjects: data.subjects.filter((item) => item.examId !== id),
    topics: data.topics.filter((item) => !subjectIds.has(item.subjectId)),
    sessions: data.sessions.filter((item) => item.examId !== id),
    reviews: data.reviews.filter((item) => item.examId !== id),
    cycle: data.cycle.filter((item) => item.examId !== id),
    weekTargets: data.weekTargets.filter((item) => item.examId !== id),
    mockExams: data.mockExams.filter((item) => item.examId !== id),
    scheduleBlocks: data.scheduleBlocks.filter((item) => item.examId !== id),
    activeExamId:
      data.activeExamId === id
        ? data.exams.find((item) => item.id !== id)?.id || null
        : data.activeExamId,
  };
}

export function removeSubject(data: AppData, id: string): AppData {
  const subject = data.subjects.find((item) => item.id === id);
  const topicIds = new Set(
    data.topics.filter((item) => item.subjectId === id).map((item) => item.id),
  );
  const removedSessionIds = new Set(
    data.sessions.filter((item) => item.subjectId === id).map((item) => item.id),
  );
  const removedCycleIds = new Set(
    data.cycle.filter((item) => item.subjectId === id).map((item) => item.id),
  );
  const nextCycle = data.cycle.filter((item) => item.subjectId !== id);
  const prevExamCycle = subject
    ? data.cycle
        .filter((item) => item.examId === subject.examId)
        .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
    : [];
  const examCycleLength = subject
    ? nextCycle.filter((item) => item.examId === subject.examId).length
    : 0;
  return {
    ...data,
    exams: subject
      ? data.exams.map((exam) => {
          if (exam.id !== subject.examId) return exam;
          const prevPos = prevExamCycle.length > 0 ? exam.cyclePosition % prevExamCycle.length : 0;
          const removedBefore = prevExamCycle
            .slice(0, prevPos)
            .filter((item) => removedCycleIds.has(item.id)).length;
          const nextPos = examCycleLength > 0 ? (prevPos - removedBefore) % examCycleLength : 0;
          const cycleChanged = removedCycleIds.size > 0;
          return {
            ...exam,
            cyclePosition: nextPos,
            lastCycleSessionId:
              cycleChanged || (exam.lastCycleSessionId && removedSessionIds.has(exam.lastCycleSessionId))
                ? undefined
                : exam.lastCycleSessionId,
          };
        })
      : data.exams,
    subjects: data.subjects.filter((item) => item.id !== id),
    topics: data.topics.filter((item) => item.subjectId !== id),
    sessions: data.sessions.filter((item) => item.subjectId !== id),
    cycle: nextCycle,
    reviews: data.reviews.filter((item) => !topicIds.has(item.topicId)),
    scheduleBlocks: data.scheduleBlocks
      .filter((item) => item.subjectId !== id)
      .map((item) => {
        let next = item;
        if (next.cycleItemId && removedCycleIds.has(next.cycleItemId))
          next = { ...next, cycleItemId: undefined };
        if (next.completedBySessionId && removedSessionIds.has(next.completedBySessionId))
          next = { ...next, completedBySessionId: undefined };
        return next;
      }),
  };
}

export function removeTopicTree(data: AppData, id: string): AppData {
  const ids = new Set(topicTreeIds(data, id));
  const removedSessionIds = new Set(
    data.sessions.filter((item) => ids.has(item.topicId)).map((item) => item.id),
  );
  return {
    ...data,
    exams: removedSessionIds.size
      ? data.exams.map((exam) =>
          exam.lastCycleSessionId && removedSessionIds.has(exam.lastCycleSessionId)
            ? { ...exam, lastCycleSessionId: undefined }
            : exam,
        )
      : data.exams,
    topics: data.topics.filter((item) => !ids.has(item.id)),
    sessions: data.sessions.filter((item) => !ids.has(item.topicId)),
    reviews: data.reviews.filter((item) => !ids.has(item.topicId)),
    scheduleBlocks: data.scheduleBlocks.map((item) => {
      let next = item;
      if (next.topicId && ids.has(next.topicId)) next = { ...next, topicId: undefined };
      if (next.completedBySessionId && removedSessionIds.has(next.completedBySessionId))
        next = { ...next, completedBySessionId: undefined };
      return next;
    }),
  };
}
