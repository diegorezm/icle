import {
  addCycleItem,
  buildCycle,
  cycleState,
  moveCycleItem,
  removeCycleItem,
  replaceCycle,
  skipToCycleItem,
  subjectsInOrder,
  updateCycleItem,
} from "@icle/domain";
import { useStoreActions, useStudyData } from "@global/store/useStore";
import { formatDuration } from "@global/utils/format";
import type { BlockState } from "@icle/ui";
import { toRoman } from "@icle/ui";
import { useMemo, useState } from "react";

/** Estado e ações da Jornada: todas as cartas da volta e a edição de cada uma. */
export function useJourney() {
  const data = useStudyData();
  const { update } = useStoreActions();
  const exam = data.exams.find((e) => e.id === data.activeExamId);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const view = useMemo(() => {
    if (!exam) return null;
    const cycle = cycleState(data, exam.id);
    const subjects = subjectsInOrder(data, exam.id);
    const subjectIndexById = new Map(subjects.map((s, i) => [s.id, i]));
    const subjectNameById = new Map(subjects.map((s) => [s.id, s.name]));
    return {
      lap: cycle.laps + 1,
      position: cycle.position,
      lapTime: formatDuration(cycle.lapMinutes),
      target: formatDuration(exam.hoursPerWeek * 60),
      subjects: subjects.map((s) => ({ id: s.id, name: s.name })),
      cards: cycle.items.map((item, i) => ({
        id: item.id,
        numeral: toRoman(i + 1),
        index: i,
        state: (i < cycle.position ? "done" : i === cycle.position ? "now" : "next") as BlockState,
        subject: subjectNameById.get(item.subjectId) ?? "Matéria",
        subjectIndex: subjectIndexById.get(item.subjectId) ?? 0,
        subjectId: item.subjectId,
        minutes: item.minutes,
      })),
    };
  }, [data, exam]);

  const examId = exam?.id ?? "";
  const card = view?.cards.find((c) => c.id === selected) ?? null;

  return {
    view,
    card,
    select: setSelected,
    adding,
    setAdding,
    regenerating,
    setRegenerating,
    setMinutes: (id: string, minutes: number) =>
      Number.isInteger(minutes) && minutes >= 5 && minutes <= 600 && update((d) => updateCycleItem(d, id, { minutes })),
    move: (id: string, direction: -1 | 1) => update((d) => moveCycleItem(d, examId, id, direction)),
    skipTo: (id: string) => update((d) => skipToCycleItem(d, examId, id)),
    remove: (id: string) => {
      update((d) => removeCycleItem(d, examId, id));
      setSelected(null);
    },
    add: (subjectId: string, minutes: number) => {
      if (!subjectId || !Number.isInteger(minutes) || minutes < 5 || minutes > 600) return;
      update((d) => addCycleItem(d, examId, subjectId, minutes));
      setAdding(false);
    },
    regenerate: () => {
      update((d) => replaceCycle(d, examId, buildCycle(d, examId)));
      setRegenerating(false);
    },
  };
}

export type Journey = ReturnType<typeof useJourney>;
