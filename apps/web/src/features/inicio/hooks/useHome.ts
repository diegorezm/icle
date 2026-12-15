import {
  type AppData,
  cycleState,
  dailyContracts,
  dueReviews,
  EXAMPLE_EXAM,
  examUsesMockExams,
  skipToCycleItem,
  startExam,
  subjectLevels,
  subjectsInOrder,
  suggestNextTopic,
  today,
  topicPath,
  weekSummary,
} from "@icle/domain";
import {
  sliceAppData,
  useActiveExamId,
  useExam,
  useExamCycle,
  useExamReviews,
  useExamSessions,
  useExamSubjects,
  useExamTopics,
  useExamWeekTargets,
} from "@global/store/queries";
import { useStoreActions } from "@global/store/useStore";
import { formatDuration, relativeDay } from "@global/utils/format";
import { type BlockState, toRoman } from "@icle/ui";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";

export type JourneyCard = {
  key: string;
  cycleItemId?: string;
  state: BlockState;
  numeral: string;
  subject: string;
  subjectIndex: number;
  topic?: string;
  minutes?: number;
  xp?: number;
};

const PAST_CARDS = 2;
const NEXT_CARDS = 4;

/** Cartas visíveis da jornada: as duas últimas concluídas, a atual, as próximas e o chefe. */
function journeyCards(
  data: AppData,
  examId: string,
  order: ReturnType<typeof subjectsInOrder>,
  topicById: ReadonlyMap<string, AppData["topics"][number]>,
  showBoss: boolean,
): JourneyCard[] {
  const { items, position } = cycleState(data, examId);
  if (!items.length) return [];
  const subjectIndexById = new Map(order.map((s, i) => [s.id, i]));
  const subjectNameById = new Map(order.map((s) => [s.id, s.name]));
  const topicName = (id: string) => {
    const topic = topicById.get(id);
    return topic ? topicPath(data, topic, topicById) : undefined;
  };
  const lastTopicByCycleItem = new Map<string, { date: string; id: string; topicId: string }>();
  for (const s of data.sessions) {
    if (!s.cycleItemId || s.examId !== examId) continue;
    const prev = lastTopicByCycleItem.get(s.cycleItemId);
    if (!prev || s.date > prev.date || (s.date === prev.date && s.id > prev.id))
      lastTopicByCycleItem.set(s.cycleItemId, { date: s.date, id: s.id, topicId: s.topicId });
  }

  const cards: JourneyCard[] = [];
  for (let i = Math.max(0, position - PAST_CARDS); i < Math.min(items.length, position + 1 + NEXT_CARDS); i += 1) {
    const item = items[i];
    const state: BlockState = i < position ? "done" : i === position ? "now" : "next";
    const topicId = state === "done" ? lastTopicByCycleItem.get(item.id)?.topicId : suggestNextTopic(data, item.subjectId)?.id;
    cards.push({
      key: item.id,
      cycleItemId: item.id,
      state,
      numeral: toRoman(i + 1),
      subject: subjectNameById.get(item.subjectId) ?? "Matéria",
      subjectIndex: subjectIndexById.get(item.subjectId) ?? 0,
      topic: topicId ? topicName(topicId) : undefined,
      minutes: item.minutes,
      xp: item.minutes,
    });
  }
  if (showBoss) {
    cards.push({
      key: "chefe",
      state: "boss",
      numeral: "Chefe",
      subject: "Simulado da volta",
      subjectIndex: 0,
      topic: `ao fim do bloco ${items.length}`,
    });
  }
  return cards;
}

/** Estado e ações da tela Início (leituras granulares da campanha ativa). */
export function useHome() {
  const examId = useActiveExamId();
  const exam = useExam(examId);
  const examSubjects = useExamSubjects(examId);
  const examTopics = useExamTopics(examId);
  const examCycle = useExamCycle(examId);
  const examReviews = useExamReviews(examId);
  const examSessions = useExamSessions(examId);
  const examWeekTargets = useExamWeekTargets(examId);
  const { update } = useStoreActions();
  const navigate = useNavigate();

  const view = useMemo(() => {
    if (!exam) return null;
    const data = sliceAppData({
      exam,
      subjects: examSubjects,
      topics: examTopics,
      cycle: examCycle,
      reviews: examReviews,
      sessions: examSessions,
      weekTargets: examWeekTargets,
    });
    const date = today();
    const cycle = cycleState(data, exam.id);
    const order = subjectsInOrder(data, exam.id);
    const topicById = new Map(data.topics.map((t) => [t.id, t]));
    const levelBySubject = new Map(subjectLevels(data, exam.id, date).map((l) => [l.subjectId, l]));
    const week = weekSummary(data, exam.id);
    const due = dueReviews(data, exam.id, date);
    const dayTarget = week.targetMinutes / 7;
    const maxDay = Math.max(dayTarget, ...week.days.map((d) => d.minutes), 1);
    return {
      exam,
      lap: cycle.laps + 1,
      position: cycle.items.length ? cycle.position + 1 : 0,
      blocks: cycle.items.length,
      cards: journeyCards(data, exam.id, order, topicById, examUsesMockExams(exam)),
      subjects: order.map((subject, index) => {
        const level = levelBySubject.get(subject.id);
        return {
          id: subject.id,
          name: subject.name,
          index,
          stars: level?.stars ?? 1,
          caption:
            level?.accuracy === null || level?.accuracy === undefined
              ? `${Math.round((level?.coverage ?? 0) * 100)}% concluído`
              : `${Math.round(level.accuracy * 100)}% de acertos`,
        };
      }),
      contracts: dailyContracts(data, exam.id, date),
      reviews: due.slice(0, 5).map((review) => {
        const topic = topicById.get(review.topicId);
        return {
          id: review.id,
          topic: topic ? topicPath(data, topic, topicById) : "Assunto",
          when: relativeDay(review.dueDate, date),
        };
      }),
      dueCount: due.length,
      week: {
        studied: formatDuration(week.minutes),
        target: formatDuration(week.targetMinutes),
        percent: week.targetMinutes ? Math.round((100 * week.minutes) / week.targetMinutes) : 0,
        days: week.days.map((day) => ({
          date: day.date,
          minutes: day.minutes,
          height: Math.round((100 * day.minutes) / maxDay),
          today: day.date === date,
        })),
      },
    };
  }, [exam, examSubjects, examTopics, examCycle, examReviews, examSessions, examWeekTargets]);

  return {
    view,
    start: (cycleItemId: string) => navigate({ to: "/estudar", search: { bloco: cycleItemId } }),
    skipTo: (cycleItemId: string) =>
      view && update((current) => skipToCycleItem(current, view.exam.id, cycleItemId)),
    review: () => navigate({ to: "/revisoes" }),
    useExample: () => update((current) => startExam(current, EXAMPLE_EXAM)),
  };
}

export type HomeView = NonNullable<ReturnType<typeof useHome>["view"]>;
