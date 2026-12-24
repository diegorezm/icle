import {
  ACCURACY_WINDOW_DAYS,
  addDays,
  type AppData,
  autoFillWeekSchedule,
  buildPomolotlUrl,
  currentWeekStart,
  cycleState,
  dailyContracts,
  daysUntil,
  dueReviews,
  EXAMPLE_EXAM,
  examProgress,
  examUsesMockExams,
  formatStartMinute,
  levelInfo,
  playerXp,
  scheduleForRange,
  sessionsBetween,
  skipToCycleItem,
  startExam,
  studiedTopicIds,
  subjectsInOrder,
  suggestNextTopic,
  today,
  topicPath,
  weeklyStreak,
  weekStartOf,
  weekSummary,
} from "@icle/domain";
import {
  sliceAppData,
  useActiveExamId,
  useExam,
  useExamCycle,
  useExamReviews,
  useExamSchedule,
  useExamSessions,
  useExamSubjects,
  useExamTopics,
  useExamWeekTargets,
} from "@global/store/queries";
import { useCollections, useStoreActions } from "@global/store/useStore";
import { formatDuration, formatShortDate, relativeDay } from "@global/utils/format";
import { type BlockState, type Hat, type Skin, toRoman } from "@icle/ui";
import { platform } from "@platform/index";
import { useLiveQuery } from "@tanstack/react-db";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";

const DAY_LABELS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"] as const;

export type RoadCard = {
  key: string;
  cycleItemId?: string;
  subjectId?: string;
  topicId?: string;
  state: BlockState;
  numeral: string;
  subject: string;
  shortSubject: string;
  subjectIndex: number;
  topic?: string;
  topicNote?: string;
  subjectNote?: string;
  minutes?: number;
  xp?: number;
};

export type OverviewBlockChip = {
  id: string;
  title: string;
  sublabel: string;
  tone: "done" | "now" | "boss" | "planned";
  subjectIndex: number;
};

export type OverviewDay = {
  date: string;
  label: string;
  isToday: boolean;
  totalMinutes: number;
  totalLabel: string;
  loadPercent: number;
  items: OverviewBlockChip[];
};

const shorten = (text: string, max = 10) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

const PAST_CARDS = 3;
const NEXT_CARDS = 4;

/** Cartas visíveis na Estrada do Reino: até 3 concluídas, a atual, próximas e o Chefe. */
function roadCards(
  data: AppData,
  examId: string,
  order: ReturnType<typeof subjectsInOrder>,
  topicById: ReadonlyMap<string, AppData["topics"][number]>,
  showBoss: boolean,
): RoadCard[] {
  const { items, position } = cycleState(data, examId);
  if (!items.length) return [];
  const subjectIndexById = new Map(order.map((s, i) => [s.id, i]));
  const subjectById = new Map(order.map((s) => [s.id, s]));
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

  const cards: RoadCard[] = [];
  const start = Math.max(0, position - PAST_CARDS);
  const end = Math.min(items.length, position + 1 + NEXT_CARDS);
  for (let i = start; i < end; i += 1) {
    const item = items[i];
    const state: BlockState = i < position ? "done" : i === position ? "now" : "next";
    const topicId =
      state === "done"
        ? lastTopicByCycleItem.get(item.id)?.topicId
        : suggestNextTopic(data, item.subjectId)?.id;
    const subjectObj = subjectById.get(item.subjectId);
    const subject = subjectObj?.name ?? "Matéria";
    const topicObj = topicId ? topicById.get(topicId) : undefined;
    cards.push({
      key: item.id,
      cycleItemId: item.id,
      subjectId: item.subjectId,
      topicId,
      state,
      numeral: toRoman(i + 1),
      subject,
      shortSubject: shorten(subject, 14),
      subjectIndex: subjectIndexById.get(item.subjectId) ?? 0,
      topic: topicId ? topicName(topicId) : undefined,
      topicNote: topicObj?.note?.trim() || undefined,
      subjectNote: subjectObj?.note?.trim() || undefined,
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
      shortSubject: "Simulado",
      subjectIndex: 0,
      topic: `Liberado ao concluir o bloco ${items.length}`,
      xp: 120,
    });
  }
  return cards;
}

/** Estado e ações da tela Início (Dashboard 5A: Estrada + Cartaz + Resumo da Semana). */
export function useHome() {
  const examId = useActiveExamId();
  const exam = useExam(examId);
  const examSubjects = useExamSubjects(examId);
  const examTopics = useExamTopics(examId);
  const examCycle = useExamCycle(examId);
  const examReviews = useExamReviews(examId);
  const examSessions = useExamSessions(examId);
  const examWeekTargets = useExamWeekTargets(examId);
  const examSchedule = useExamSchedule(examId);
  const { userSettings } = useCollections();
  const { data: settingsRows } = useLiveQuery((q) => q.from({ s: userSettings }));
  const skin = (settingsRows?.[0]?.skin ?? "rosa") as Skin;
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
      scheduleBlocks: examSchedule,
    });
    const date = today();
    const cycle = cycleState(data, exam.id);
    const order = subjectsInOrder(data, exam.id);
    const subjectById = new Map(order.map((s, index) => [s.id, { name: s.name, index }]));
    const topicById = new Map(data.topics.map((t) => [t.id, t]));
    const week = weekSummary(data, exam.id);
    const due = dueReviews(data, exam.id, date);
    const usesMockExams = examUsesMockExams(exam);
    const cards = roadCards(data, exam.id, order, topicById, usesMockExams);
    const bossRemaining = Math.max(0, cycle.items.length - cycle.position);
    const bossProgressPercent = cycle.items.length
      ? Math.round((100 * bossRemaining) / cycle.items.length)
      : 0;

    // Mascote usa a patente da campanha/estudo.
    const xp = playerXp(data, date).total;
    const hat = levelInfo(xp).hat as Hat;

    // Overview semanal fixo (SEG..DOM): tempo real vence o previsto, sem somar em dobro.
    const weekStart = weekStartOf(date);
    const weekEnd = addDays(weekStart, 6);
    const weekBlocks = scheduleForRange(data, exam.id, weekStart, weekEnd);
    const weekSessions = sessionsBetween(data, exam.id, weekStart, weekEnd);
    const sessionById = new Map(weekSessions.map((s) => [s.id, s]));
    const linkedSessionIds = new Set(
      weekBlocks.map((b) => b.completedBySessionId).filter((id): id is string => Boolean(id)),
    );
    const cycleOrderById = new Map(cycle.items.map((item, i) => [item.id, i + 1]));
    const currentCycleId = cycle.next?.id;

    const overviewDays: OverviewDay[] = Array.from({ length: 7 }, (_, i) => {
      const dayDate = addDays(weekStart, i);
      const isPast = dayDate < date;
      const isToday = dayDate === date;
      const dayBlocks = weekBlocks.filter((b) => b.date === dayDate);
      const daySessions = weekSessions.filter((s) => s.date === dayDate);

      const completedFromBlocks = dayBlocks
        .filter((b) => Boolean(b.completedBySessionId))
        .map<OverviewBlockChip>((b) => {
          const sub = b.subjectId ? subjectById.get(b.subjectId) : undefined;
          const num = b.cycleItemId ? cycleOrderById.get(b.cycleItemId) : undefined;
          const linked = b.completedBySessionId ? sessionById.get(b.completedBySessionId) : undefined;
          const actualMinutes = linked?.minutes ?? b.durationMinutes;
          const rawName =
            b.title ??
            sub?.name ??
            (b.kind === "review" ? "Revisões" : b.kind === "mock" ? "Simulado" : "Estudo");
          const title = num ? `${toRoman(num)} · ${shorten(rawName, 7)}` : shorten(rawName, 10);
          return {
            id: b.id,
            title,
            sublabel: `${formatStartMinute(b.startMinute)} · ${actualMinutes}m`,
            tone: "done",
            subjectIndex: sub?.index ?? 0,
          };
        });

      const unlinkedDone = daySessions
        .filter((s) => !linkedSessionIds.has(s.id))
        .map<OverviewBlockChip>((s) => {
          const sub = subjectById.get(s.subjectId);
          return {
            id: s.id,
            title: shorten(sub?.name ?? "Estudo", 10),
            sublabel: `${s.minutes}m`,
            tone: "done",
            subjectIndex: sub?.index ?? 0,
          };
        });

      // Dias passados mostram apenas o que foi realmente estudado (sem culpa nem inflação).
      const pendingPlanned = isPast
        ? []
        : dayBlocks
            .filter((b) => !b.completedBySessionId)
            .map<OverviewBlockChip>((b) => {
              const sub = b.subjectId ? subjectById.get(b.subjectId) : undefined;
              const num = b.cycleItemId ? cycleOrderById.get(b.cycleItemId) : undefined;
              const rawName =
                b.title ??
                sub?.name ??
                (b.kind === "review" ? "Revisões" : b.kind === "mock" ? "Simulado" : "Estudo");
              const title = num ? `${toRoman(num)} · ${shorten(rawName, 7)}` : shorten(rawName, 10);
              return {
                id: b.id,
                title,
                sublabel: `${formatStartMinute(b.startMinute)} · ${b.durationMinutes}m`,
                tone:
                  b.kind === "mock"
                    ? "boss"
                    : currentCycleId && b.cycleItemId === currentCycleId
                      ? "now"
                      : "planned",
                subjectIndex: sub?.index ?? 0,
              };
            });

      const items = [...completedFromBlocks, ...unlinkedDone, ...pendingPlanned];
      const studiedMinutes = daySessions.reduce((sum, s) => sum + s.minutes, 0);
      const pendingMinutes = isPast
        ? 0
        : dayBlocks
            .filter((b) => !b.completedBySessionId)
            .reduce((sum, b) => sum + b.durationMinutes, 0);
      const totalMinutes = isPast ? studiedMinutes : studiedMinutes + pendingMinutes;

      const totalLabel = isPast
        ? studiedMinutes > 0
          ? formatDuration(studiedMinutes)
          : "livre"
        : isToday
          ? studiedMinutes > 0 && pendingMinutes > 0
            ? `${formatDuration(studiedMinutes)} / ${formatDuration(studiedMinutes + pendingMinutes)}`
            : totalMinutes > 0
              ? formatDuration(totalMinutes)
              : "livre"
          : pendingMinutes > 0
            ? formatDuration(pendingMinutes)
            : "livre";

      return {
        date: dayDate,
        label: DAY_LABELS[i],
        isToday,
        totalMinutes,
        totalLabel,
        loadPercent: Math.min(100, Math.round((totalMinutes / 180) * 100)),
        items,
      };
    });

    // Métricas compactas do Pulso da Campanha (faixa inferior do desktop).
    const studiedSet = studiedTopicIds(data);
    const totalTopics = data.topics.length;
    const studiedTopics = data.topics.filter((t) => studiedSet.has(t.id)).length;
    const windowStart = addDays(date, -ACCURACY_WINDOW_DAYS);
    const recent = data.sessions.filter((s) => s.examId === exam.id && s.date >= windowStart);
    const recentQuestions = recent.reduce((sum, s) => sum + (s.questions ?? 0), 0);
    const recentCorrect = recent.reduce((sum, s) => sum + (s.correct ?? 0), 0);
    const accuracyPercent = recentQuestions > 0 ? Math.round((100 * recentCorrect) / recentQuestions) : null;
    const streakWeeks = weeklyStreak(data, exam.id, date).weeks;
    const daysToExam = exam.examDate ? daysUntil(exam.examDate, date) : null;

    return {
      exam,
      today: date,
      skin,
      hat,
      usesMockExams,
      lap: cycle.laps + 1,
      position: cycle.items.length ? cycle.position + 1 : 0,
      blocks: cycle.items.length,
      bossRemaining,
      bossProgressPercent,
      cards,
      contracts: dailyContracts(data, exam.id, date),
      reviews: due.slice(0, 4).map((review) => {
        const topic = topicById.get(review.topicId);
        return {
          id: review.id,
          topic: topic ? topicPath(data, topic, topicById) : "Assunto",
          when: relativeDay(review.dueDate, date),
        };
      }),
      dueCount: due.length,
      pulse: {
        coveragePercent: examProgress(data, exam.id),
        studiedTopics,
        totalTopics,
        accuracyPercent,
        recentQuestions,
        streakWeeks,
        daysToExam,
      },
      week: {
        rangeLabel: `${formatShortDate(weekStart)} – ${formatShortDate(weekEnd)}`,
        studied: formatDuration(week.minutes),
        target: formatDuration(week.targetMinutes),
        percent: week.targetMinutes ? Math.round((100 * week.minutes) / week.targetMinutes) : 0,
        hasPlannedBlocks: weekBlocks.length > 0,
        overviewDays,
      },
    };
  }, [
    exam,
    examSubjects,
    examTopics,
    examCycle,
    examReviews,
    examSessions,
    examWeekTargets,
    examSchedule,
    skin,
  ]);

  return {
    view,
    canOpenPomolotl: Boolean(platform.externalTimerLinks),
    start: (cycleItemId: string) => navigate({ to: "/estudar", search: { bloco: cycleItemId } }),
    resumeStudy: () => navigate({ to: "/estudar" }),
    openMockExams: () => navigate({ to: "/simulados" }),
    skipTo: (cycleItemId: string) =>
      view && update((current) => skipToCycleItem(current, view.exam.id, cycleItemId)),
    openInPomolotl: (card: RoadCard) => {
      if (!platform.externalTimerLinks || !view || !card.subjectId) return;
      const url = buildPomolotlUrl({
        subjectName: card.subject,
        topicName: card.topic ?? null,
        examId: view.exam.id,
        subjectId: card.subjectId,
        topicId: card.topicId ?? null,
        cycleItemId: card.cycleItemId ?? null,
      });
      platform.openExternalProtocol(url);
    },
    review: () => navigate({ to: "/revisoes" }),
    autoFillWeek: () =>
      view && update((current) => autoFillWeekSchedule(current, view.exam.id, currentWeekStart(), today())),
    useExample: () => update((current) => startExam(current, EXAMPLE_EXAM)),
  };
}

export type HomeViewModel = NonNullable<ReturnType<typeof useHome>["view"]>;
