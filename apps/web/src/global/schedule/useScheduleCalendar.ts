import {
  addDays,
  addScheduleBlock,
  autoFillWeekSchedule,
  buildPomolotlUrl,
  clearPastPendingSchedule,
  copyWeekSchedule,
  currentWeekStart,
  cycleState,
  deleteScheduleBlock,
  examUsesMockExams,
  formatStartMinute,
  moveScheduleBlock,
  type ScheduleBlock,
  type ScheduleBlockKind,
  type ScheduleBlockPatch,
  scheduleForRange,
  sessionsBetween,
  subjectsInOrder,
  suggestNextTopic,
  today,
  topicPath,
  updateScheduleBlock,
  weekStartOf,
} from "@icle/domain";
import {
  sliceAppData,
  useActiveExamId,
  useExam,
  useExamCycle,
  useExamSchedule,
  useExamSessions,
  useExamSubjects,
  useExamTopics,
} from "@global/store/queries";
import { useStoreActions } from "@global/store/useStore";
import { formatDuration, formatShortDate } from "@global/utils/format";
import { toRoman } from "@icle/ui";
import { platform } from "@platform/index";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";

const DAY_LABELS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"] as const;
const DAY_FULL = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"] as const;

export const CALENDAR_HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06h..22h

export type TrayItem = {
  key: string;
  label: string;
  shortLabel: string;
  durationMinutes: number;
  kind: ScheduleBlockKind;
  subjectId?: string;
  subjectIndex: number;
  topicId?: string;
  cycleItemId?: string;
  title?: string;
};

export type CalendarBlockView = {
  block: ScheduleBlock;
  label: string;
  shortLabel: string;
  topicLabel?: string;
  timeLabel: string;
  durationLabel: string;
  /** Minutos reais da sessão vinculada, quando o bloco foi concluído. */
  actualMinutes?: number;
  subjectIndex: number;
  done: boolean;
  isCurrentCycle: boolean;
};

export type UnlinkedSessionView = {
  id: string;
  label: string;
  shortLabel: string;
  minutes: number;
  type: string;
};

export type CalendarDayView = {
  date: string;
  label: string;
  fullLabel: string;
  dayNum: string;
  isToday: boolean;
  totalMinutes: number;
  totalLabel: string;
  loadPercent: number;
  blocks: CalendarBlockView[];
  unlinkedSessions: UnlinkedSessionView[];
};

const shorten = (text: string, max = 14) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

/** Estado e ações da agenda semanal (compartilhada entre modal da Home e `/semana`). */
export function useScheduleCalendar(initialDate?: string) {
  const examId = useActiveExamId();
  const exam = useExam(examId);
  const examSubjects = useExamSubjects(examId);
  const examTopics = useExamTopics(examId);
  const examCycle = useExamCycle(examId);
  const examSessions = useExamSessions(examId);
  const examSchedule = useExamSchedule(examId);
  const { update } = useStoreActions();
  const navigate = useNavigate();

  const [weekStart, setWeekStart] = useState(() =>
    initialDate ? weekStartOf(initialDate) : currentWeekStart(),
  );
  const [selectedDay, setSelectedDay] = useState(() => initialDate || today());
  const [pickedTrayKey, setPickedTrayKey] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<ScheduleBlock[][]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const commit = useCallback(
    (label: string, fn: (data: ReturnType<typeof sliceAppData>) => ReturnType<typeof sliceAppData>) => {
      update((before) => {
        const after = fn(before);
        if (after.scheduleBlocks !== before.scheduleBlocks) {
          setUndoStack((stack) => [...stack.slice(-14), before.scheduleBlocks]);
          setToast(label);
        }
        return after;
      });
    },
    [update],
  );

  const undo = useCallback(() => {
    setUndoStack((stack) => {
      const prev = stack.at(-1);
      if (!prev) return stack;
      update((current) => ({ ...current, scheduleBlocks: prev }));
      setToast("Alteração desfeita.");
      return stack.slice(0, -1);
    });
  }, [update]);

  // Atalho Ctrl+Z / Cmd+Z para desfazer movimentos na agenda.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        const target = e.target as HTMLElement | null;
        if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
        if (undoStack.length > 0) {
          e.preventDefault();
          undo();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, undoStack.length]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const model = useMemo(() => {
    if (!examId || !exam) return null;
    const data = sliceAppData({
      exam,
      subjects: examSubjects,
      topics: examTopics,
      cycle: examCycle,
      sessions: examSessions,
      scheduleBlocks: examSchedule,
    });
    const nowDate = today();
    const order = subjectsInOrder(data, examId);
    const subjectById = new Map(order.map((s, index) => [s.id, { subject: s, index }]));
    const topicById = new Map(data.topics.map((t) => [t.id, t]));
    const cycle = cycleState(data, examId);
    const cycleOrderById = new Map(cycle.items.map((item, i) => [item.id, i + 1]));
    const currentCycleId = cycle.next?.id;
    const usesMock = examUsesMockExams(exam);

    const weekEnd = addDays(weekStart, 6);
    const weekBlocks = scheduleForRange(data, examId, weekStart, weekEnd);
    const weekSessions = sessionsBetween(data, examId, weekStart, weekEnd);
    const sessionById = new Map(weekSessions.map((s) => [s.id, s]));
    const linkedSessionIds = new Set(
      weekBlocks.map((b) => b.completedBySessionId).filter((id): id is string => Boolean(id)),
    );
    const pastPendingCount = data.scheduleBlocks.filter(
      (b) => b.examId === examId && b.date < nowDate && !b.completedBySessionId,
    ).length;

    const toView = (block: ScheduleBlock): CalendarBlockView => {
      const sub = block.subjectId ? subjectById.get(block.subjectId) : undefined;
      const num = block.cycleItemId ? cycleOrderById.get(block.cycleItemId) : undefined;
      const baseName =
        block.title ??
        sub?.subject.name ??
        (block.kind === "review" ? "Revisões" : block.kind === "mock" ? "Simulado" : "Estudo");
      const label = num ? `${toRoman(num)} · ${baseName}` : baseName;
      const shortLabel = num ? `${toRoman(num)} · ${shorten(baseName, 9)}` : shorten(baseName, 11);
      const topic = block.topicId ? topicById.get(block.topicId) : undefined;
      const linked = block.completedBySessionId ? sessionById.get(block.completedBySessionId) : undefined;
      const actualMinutes = linked?.minutes;
      return {
        block,
        label,
        shortLabel,
        topicLabel: topic ? topicPath(data, topic, topicById) : undefined,
        timeLabel: formatStartMinute(block.startMinute),
        durationLabel: formatDuration(actualMinutes ?? block.durationMinutes),
        actualMinutes,
        subjectIndex: sub?.index ?? 0,
        done: Boolean(block.completedBySessionId),
        isCurrentCycle: Boolean(currentCycleId && block.cycleItemId === currentCycleId && !block.completedBySessionId),
      };
    };

    const days: CalendarDayView[] = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(weekStart, i);
      const isPast = date < nowDate;
      const isToday = date === nowDate;
      const dayBlocks = weekBlocks.filter((b) => b.date === date).map(toView);
      const daySessions = weekSessions.filter((s) => s.date === date);
      const unlinkedSessions: UnlinkedSessionView[] = daySessions
        .filter((s) => !linkedSessionIds.has(s.id))
        .map((s) => {
          const name = subjectById.get(s.subjectId)?.subject.name ?? "Estudo";
          return {
            id: s.id,
            label: `${name} (${s.type})`,
            shortLabel: shorten(name, 10),
            minutes: s.minutes,
            type: s.type,
          };
        });

      const studiedMinutes = daySessions.reduce((sum, s) => sum + s.minutes, 0);
      const pendingMinutes = dayBlocks
        .filter((b) => !b.done)
        .reduce((sum, b) => sum + b.block.durationMinutes, 0);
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
            : studiedMinutes > 0
              ? formatDuration(studiedMinutes)
              : "livre";

      return {
        date,
        label: DAY_LABELS[i],
        fullLabel: `${DAY_FULL[i]} (${formatShortDate(date)})`,
        dayNum: date.slice(8, 10),
        isToday,
        totalMinutes,
        totalLabel,
        loadPercent: Math.min(100, Math.round((totalMinutes / 180) * 100)),
        blocks: dayBlocks,
        unlinkedSessions,
      };
    });

    // Fila do ciclo começando pelo bloco atual + Revisões + Prática + Simulado
    const orderedCycle = [...cycle.items.slice(cycle.position), ...cycle.items.slice(0, cycle.position)];
    const trayItems: TrayItem[] = [
      ...orderedCycle.slice(0, 5).map((item) => {
        const sub = subjectById.get(item.subjectId);
        const num = cycleOrderById.get(item.id) ?? 1;
        const name = sub?.subject.name ?? "Matéria";
        const suggested = suggestNextTopic(data, item.subjectId);
        return {
          key: `cycle:${item.id}`,
          label: `${toRoman(num)} · ${name}`,
          shortLabel: `${toRoman(num)} · ${shorten(name, 10)}`,
          durationMinutes: item.minutes,
          kind: "cycle" as const,
          subjectId: item.subjectId,
          subjectIndex: sub?.index ?? 0,
          topicId: suggested?.id,
          cycleItemId: item.id,
        };
      }),
      {
        key: "review",
        label: "Revisões",
        shortLabel: "Revisões",
        durationMinutes: 30,
        kind: "review",
        subjectIndex: 0,
        title: "Revisões",
      },
      {
        key: "practice",
        label: "Prática / Questões",
        shortLabel: "Prática",
        durationMinutes: 45,
        kind: "practice",
        subjectIndex: 2,
        title: "Prática",
      },
      ...(usesMock
        ? [
            {
              key: "mock",
              label: "Simulado (Chefe)",
              shortLabel: "Simulado",
              durationMinutes: 90,
              kind: "mock" as const,
              subjectIndex: 1,
              title: "Simulado",
            },
          ]
        : []),
    ];

    const rangeLabel = `${formatShortDate(weekStart)} – ${formatShortDate(weekEnd)}`;
    const totalStudied = weekSessions.reduce((sum, s) => sum + s.minutes, 0);
    const totalPendingFuture = weekBlocks
      .filter((b) => !b.completedBySessionId && b.date >= nowDate)
      .reduce((sum, b) => sum + b.durationMinutes, 0);
    const hasUnlinkedSessions = days.some((d) => d.unlinkedSessions.length > 0);
    const earliestBlockHour = weekBlocks.length
      ? Math.min(...weekBlocks.map((b) => Math.floor(b.startMinute / 60)))
      : Math.max(6, Math.min(20, new Date().getHours() - 1));

    return {
      exam,
      subjects: order,
      days,
      allBlocks: weekBlocks.map(toView),
      trayItems,
      rangeLabel,
      totalPlannedLabel:
        totalStudied > 0 && totalPendingFuture > 0
          ? `${formatDuration(totalStudied)} feitos · ${formatDuration(totalPendingFuture)} planejados`
          : totalStudied > 0
            ? `${formatDuration(totalStudied)} feitos`
            : formatDuration(totalPendingFuture),
      hasUnlinkedSessions,
      initialScrollHour: Math.max(6, earliestBlockHour),
      pastPendingCount,
      isCurrentWeek: weekStart === weekStartOf(nowDate),
    };
  }, [examId, exam, examSubjects, examTopics, examCycle, examSessions, examSchedule, weekStart]);

  const activeTray =
    model?.trayItems.find((t) => t.key === pickedTrayKey) ?? model?.trayItems[0] ?? null;
  const editingBlock = model?.allBlocks.find((b) => b.block.id === editingId) ?? null;

  return {
    model,
    weekStart,
    selectedDay,
    setSelectedDay: (date: string) => {
      setSelectedDay(date);
      setWeekStart(weekStartOf(date));
    },
    previousWeek: () => setWeekStart((w) => addDays(w, -7)),
    nextWeek: () => setWeekStart((w) => addDays(w, 7)),
    goToday: () => {
      const now = today();
      setWeekStart(weekStartOf(now));
      setSelectedDay(now);
    },
    activeTray,
    pickTray: (key: string) => setPickedTrayKey(key),
    placeTrayItem: (item: TrayItem, date: string, startMinute: number) => {
      if (!examId) return;
      commit(`Encaixado: ${item.shortLabel}`, (d) =>
        addScheduleBlock(d, {
          examId,
          date,
          startMinute,
          durationMinutes: item.durationMinutes,
          kind: item.kind,
          subjectId: item.subjectId,
          topicId: item.topicId,
          cycleItemId: item.cycleItemId,
          title: item.title,
        }),
      );
    },
    moveBlock: (blockId: string, date: string, startMinute: number) => {
      commit("Bloco movido.", (d) => moveScheduleBlock(d, blockId, { date, startMinute }));
    },
    resizeBlock: (blockId: string, durationMinutes: number) => {
      commit(`Duração ajustada para ${formatDuration(durationMinutes)}.`, (d) =>
        updateScheduleBlock(d, blockId, { durationMinutes }),
      );
    },
    updateBlock: (blockId: string, patch: ScheduleBlockPatch) => {
      commit("Bloco atualizado.", (d) => updateScheduleBlock(d, blockId, patch));
      setEditingId(null);
    },
    patchBlock: (blockId: string, patch: ScheduleBlockPatch) => {
      commit("Bloco atualizado.", (d) => updateScheduleBlock(d, blockId, patch));
    },
    removeBlock: (blockId: string) => {
      commit("Bloco removido da agenda.", (d) => deleteScheduleBlock(d, blockId));
      setEditingId(null);
    },
    moveToTomorrow: (block: ScheduleBlock) => {
      const nextDate = addDays(block.date, 1);
      commit("Bloco movido para o dia seguinte.", (d) =>
        moveScheduleBlock(d, block.id, { date: nextDate, startMinute: block.startMinute }),
      );
      setEditingId(null);
    },
    autoFill: () => {
      if (!examId) return;
      commit("Próximos blocos encaixados na semana.", (d) =>
        autoFillWeekSchedule(d, examId, weekStart, today()),
      );
    },
    copyPreviousWeek: () => {
      if (!examId) return;
      commit("Grade da semana anterior copiada.", (d) =>
        copyWeekSchedule(d, examId, addDays(weekStart, -7), weekStart),
      );
    },
    clearPastPending: () => {
      if (!examId) return;
      commit("Blocos pendentes anteriores limpos.", (d) =>
        clearPastPendingSchedule(d, examId, today()),
      );
    },
    canUndo: undoStack.length > 0,
    undo,
    toast,
    editingBlock,
    openBlock: (id: string) => setEditingId(id),
    closeBlock: () => setEditingId(null),
    startStudy: (view: CalendarBlockView) => {
      const b = view.block;
      setEditingId(null);
      if (b.kind === "mock") {
        void navigate({ to: "/simulados" });
        return;
      }
      if (b.kind === "review" && !b.subjectId) {
        void navigate({ to: "/revisoes" });
        return;
      }
      void navigate({
        to: "/estudar",
        search: {
          agenda: b.id,
          ...(b.cycleItemId ? { bloco: b.cycleItemId } : {}),
          ...(b.topicId ? { assunto: b.topicId } : {}),
        },
      });
    },
    canOpenPomolotl: Boolean(platform.externalTimerLinks),
    openInPomolotl: (view: CalendarBlockView) => {
      if (!platform.externalTimerLinks || !examId) return;
      const b = view.block;
      const url = buildPomolotlUrl({
        subjectName: view.label,
        topicName: view.topicLabel ?? null,
        examId,
        subjectId: b.subjectId ?? "",
        topicId: b.topicId ?? null,
        cycleItemId: b.cycleItemId ?? null,
      });
      platform.openExternalProtocol(url);
    },
  };
}

export type ScheduleCalendarController = ReturnType<typeof useScheduleCalendar>;
