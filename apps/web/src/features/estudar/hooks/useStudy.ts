import {
  addTopic,
  type AppData,
  buildPomolotlUrl,
  celebrationsBetween,
  cycleState,
  dailyContracts,
  elapsedMinutes,
  elapsedMs,
  formatClock,
  GENERAL_TOPIC,
  getCycleItems,
  isDateKey,
  levelInfo,
  markCelebrationsSeen,
  pauseTimer,
  playerProfile,
  playerXp,
  recordSession,
  resumeTimer,
  sessionXp,
  startTimer,
  STUDY_TYPES,
  type StudyType,
  subjectsInOrder,
  suggestNextTopic,
  suggestStudyAction,
  today,
  topicPath,
  topicsInOrder,
  updateSubject,
  updateTopicNote,
  validateSession,
} from "@icle/domain";
import { celebrationStore } from "@global/celebrations/celebrationStore";
import { apiFetch } from "@global/http";
import { queryClient } from "@global/query";
import { useStoreActions, useStudyData } from "@global/store/useStore";
import { PENDING_TIMER_QUERY_KEY } from "@global/timer/usePendingCompletions";
import { playChime, POMODORO_PRESETS, type PomodoroMode, timerPrefs, useTimerPrefs } from "@global/timer/timerPrefs";
import { timerStore, useNow, useTimerState } from "@global/timer/timerStore";
import { formatDuration, relativeDay } from "@global/utils/format";
import { extractSafeLinks } from "@global/utils/links";
import { platform } from "@platform/index";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type StudySearch = {
  bloco?: string;
  assunto?: string;
  tipo?: string;
  minutos?: string;
  data?: string;
  pendentes?: string;
  agenda?: string;
};

function parsePositiveMinutes(value?: string): string {
  if (!value) return "";
  const num = Number(value);
  return Number.isInteger(num) && num >= 1 && num <= 480 ? String(num) : "";
}

function parsePendingIds(value?: string): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const TYPES: StudyType[] = [...STUDY_TYPES];
const asType = (value?: string): StudyType | undefined =>
  TYPES.find((t) => t.toLowerCase() === value?.toLowerCase());

type Choice = {
  subjectId: string;
  topicId: string;
  type: StudyType;
  cycleItemId?: string;
  plannedMinutes?: number;
};

/** Ponto de partida pedido pela URL: bloco da agenda, bloco do ciclo, assunto (revisão) ou estudo livre. */
function initialChoice(data: AppData, examId: string, search: StudySearch): Choice {
  const scheduled = search.agenda
    ? data.scheduleBlocks.find((b) => b.id === search.agenda && b.examId === examId)
    : undefined;
  if (scheduled) {
    const subjectId =
      scheduled.subjectId ??
      (scheduled.cycleItemId
        ? getCycleItems(data, examId).find((i) => i.id === scheduled.cycleItemId)?.subjectId
        : undefined) ??
      subjectsInOrder(data, examId)[0]?.id ??
      "";
    const topicId =
      scheduled.topicId ?? (subjectId ? (suggestNextTopic(data, subjectId)?.id ?? "") : "");
    const fallbackType: StudyType =
      scheduled.kind === "review"
        ? "Revisão"
        : scheduled.kind === "practice"
          ? "Prática"
          : subjectId && topicId
            ? suggestStudyAction(data, examId, subjectId, topicId).type
            : "Teoria";
    return {
      subjectId,
      topicId,
      type: asType(search.tipo) ?? fallbackType,
      ...(scheduled.cycleItemId ? { cycleItemId: scheduled.cycleItemId } : {}),
      plannedMinutes: scheduled.durationMinutes,
    };
  }
  const blockId = search.bloco ?? (search.assunto ? undefined : cycleState(data, examId).next?.id);
  const block = blockId ? getCycleItems(data, examId).find((i) => i.id === blockId) : undefined;
  if (block) {
    const topicId = suggestNextTopic(data, block.subjectId)?.id ?? "";
    const suggestedType = topicId ? suggestStudyAction(data, examId, block.subjectId, topicId).type : "Teoria";
    return {
      subjectId: block.subjectId,
      topicId,
      type: asType(search.tipo) ?? suggestedType,
      cycleItemId: block.id,
      plannedMinutes: block.minutes,
    };
  }
  const topic = search.assunto ? data.topics.find((t) => t.id === search.assunto) : undefined;
  if (topic)
    return { subjectId: topic.subjectId, topicId: topic.id, type: asType(search.tipo) ?? "Revisão" };
  const subject = subjectsInOrder(data, examId)[0];
  const topicId = subject ? (suggestNextTopic(data, subject.id)?.id ?? "") : "";
  const suggestedType = subject && topicId ? suggestStudyAction(data, examId, subject.id, topicId).type : "Teoria";
  return {
    subjectId: subject?.id ?? "",
    topicId,
    type: asType(search.tipo) ?? suggestedType,
  };
}

/** Estado e ações da tela Estudar: cronômetro, Pomodoro opcional, atalhos e registro. */
export function useStudy(search: StudySearch) {
  const data = useStudyData();
  const { update } = useStoreActions();
  const navigate = useNavigate();
  const exam = data.exams.find((e) => e.id === data.activeExamId);
  const timer = useTimerState();
  const prefs = useTimerPrefs();
  const [breakEndsAt, setBreakEndsAt] = useState<number | null>(null);
  const now = useNow(Boolean(timer?.runningSince) || breakEndsAt !== null);

  const [choiceState, setChoiceState] = useState<{ examId: string; choice: Choice } | null>(() =>
    exam ? { examId: exam.id, choice: initialChoice(data, exam.id, search) } : null,
  );
  const choice = useMemo(
    () =>
      !exam
        ? null
        : choiceState?.examId === exam.id
          ? choiceState.choice
          : initialChoice(data, exam.id, search),
    [exam, choiceState, data, search],
  );

  // Com cronômetro ativo, ele manda na campanha/matéria/assunto em estudo.
  const active = useMemo(
    () => timer ?? (choice && exam ? { ...choice, examId: exam.id } : null),
    [timer, choice, exam],
  );
  const activeExamId = active?.examId ?? exam?.id ?? "";
  const activeSubjectId = active?.subjectId;
  const activeTopicId = active?.topicId;
  const activeCycleItemId = active?.cycleItemId;

  const initialMinutes = parsePositiveMinutes(search.minutos);
  const initialDate = search.data && isDateKey(search.data) ? search.data : today();
  const pendingIds = useMemo(() => parsePendingIds(search.pendentes), [search.pendentes]);
  const [form, setForm] = useState({
    minutes: initialMinutes,
    date: initialDate,
    questions: "",
    correct: "",
    note: "",
  });
  const [error, setError] = useState("");
  const [registering, setRegistering] = useState(Boolean(initialMinutes));
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const { subjects, subject, subjectIndex, topicLabels, topic, blockNumeral, guide } = useMemo(() => {
    const subjects = activeExamId ? subjectsInOrder(data, activeExamId) : [];
    const topicById = new Map(data.topics.map((t) => [t.id, t]));
    const topics = activeSubjectId ? topicsInOrder(data, activeSubjectId) : [];
    const subject = subjects.find((s) => s.id === activeSubjectId);
    const subjectIndex = subjects.findIndex((s) => s.id === activeSubjectId);
    const currentTopic = activeTopicId ? topicById.get(activeTopicId) : undefined;
    const blockNumeral = activeCycleItemId
      ? getCycleItems(data, activeExamId).findIndex((i) => i.id === activeCycleItemId) + 1
      : 0;
    const date = today();
    const suggestion =
      activeExamId && activeSubjectId && activeTopicId
        ? suggestStudyAction(data, activeExamId, activeSubjectId, activeTopicId, date)
        : null;
    const rawLast = suggestion?.lastTopicSession ?? suggestion?.lastSubjectSession;
    const lastTopic = rawLast ? topicById.get(rawLast.topicId) : undefined;
    const lastSession = rawLast
      ? {
          isSameTopic: Boolean(suggestion?.lastTopicSession),
          when: relativeDay(rawLast.date, date),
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
    const subjectNote = subject?.note ?? "";
    const topicNote = currentTopic?.note ?? "";
    const isGenericOnly = topics.length === 1 && topics[0].name === GENERAL_TOPIC;
    return {
      subjects,
      subject,
      subjectIndex,
      topicLabels: topics.map((t) => ({ id: t.id, label: topicPath(data, t, topicById) })),
      topic: currentTopic ? topicPath(data, currentTopic, topicById) : undefined,
      blockNumeral,
      guide: {
        suggestion,
        lastSession,
        subjectNote,
        subjectLinks: extractSafeLinks(subjectNote),
        topicNote,
        topicLinks: extractSafeLinks(topicNote),
        isGenericOnly,
        hasTopic: Boolean(currentTopic),
      },
    };
  }, [data, activeExamId, activeSubjectId, activeTopicId, activeCycleItemId]);

  const change = (patch: Partial<Choice & { subjectName?: string }>) => {
    if (timer) timerStore.set({ ...timer, ...patch });
    else if (exam && choice) setChoiceState({ examId: exam.id, choice: { ...choice, ...patch } });
  };

  const elapsed = timer ? elapsedMs(timer, now) : 0;
  const profile = useMemo(() => playerProfile(data, today()), [data]);
  const minutesValue = Number(form.minutes) || (timer ? elapsedMinutes(timer, now) : (active?.plannedMinutes ?? 0));
  const preview = useMemo(
    () => sessionXp({ minutes: minutesValue, correct: Number(form.correct) || 0 }),
    [minutesValue, form.correct],
  );

  // Pomodoro: calcula o tempo até a próxima pausa e toca som ao fim do intervalo.
  const preset = POMODORO_PRESETS[prefs.pomodoro];
  const workMs = preset.workMinutes * 60_000;
  const pomodoroBlockIndex = workMs > 0 && timer ? Math.floor(elapsed / workMs) : 0;
  const lastBlockRef = useRef(0);
  useEffect(() => {
    if (!timer || !workMs) {
      lastBlockRef.current = 0;
      return;
    }
    if (pomodoroBlockIndex > lastBlockRef.current) {
      lastBlockRef.current = pomodoroBlockIndex;
      if (prefs.sound) playChime();
    }
  }, [timer, workMs, pomodoroBlockIndex, prefs.sound]);

  const breakRemainingMs = breakEndsAt !== null && now > 0 ? Math.max(0, breakEndsAt - now) : 0;
  const breakNotifiedRef = useRef(false);
  useEffect(() => {
    if (breakEndsAt === null) {
      breakNotifiedRef.current = false;
      return;
    }
    if (breakRemainingMs === 0 && !breakNotifiedRef.current) {
      breakNotifiedRef.current = true;
      if (prefs.sound) playChime();
    }
  }, [breakEndsAt, breakRemainingMs, prefs.sound]);

  const pomodoroStatus = useMemo(() => {
    if (breakEndsAt !== null) {
      return {
        onBreak: true,
        breakDone: breakRemainingMs === 0,
        label: breakRemainingMs === 0 ? "Pausa concluída" : `Pausa · ${formatClock(breakRemainingMs)}`,
      };
    }
    if (!workMs || !timer) return null;
    const untilBreak = workMs - (elapsed % workMs);
    return {
      onBreak: false,
      breakDone: false,
      suggestBreak: pomodoroBlockIndex > 0 && elapsed % workMs < 60_000,
      label: `Próxima pausa em ${formatClock(untilBreak)}`,
    };
  }, [breakEndsAt, breakRemainingMs, workMs, timer, elapsed, pomodoroBlockIndex]);

  const start = useCallback(() => {
    if (!active || !activeExamId) return;
    setBreakEndsAt(null);
    timerStore.set(startTimer({ ...active, examId: activeExamId, subjectName: subject?.name }, Date.now()));
  }, [active, activeExamId, subject?.name]);

  const pause = useCallback(() => {
    if (timer) timerStore.set(pauseTimer(timer, Date.now()));
  }, [timer]);

  const resume = useCallback(() => {
    setBreakEndsAt(null);
    if (timer) timerStore.set(resumeTimer(timer, Date.now()));
  }, [timer]);

  const startBreak = () => {
    if (!preset.breakMinutes) return;
    if (timer?.runningSince) timerStore.set(pauseTimer(timer, Date.now()));
    setBreakEndsAt(Date.now() + preset.breakMinutes * 60_000);
  };

  const openRegister = useCallback(() => {
    setError("");
    setBreakEndsAt(null);
    setForm((f) => ({
      ...f,
      date: today(),
      minutes: String(timer ? elapsedMinutes(timer, Date.now()) : minutesValue || 30),
    }));
    if (timer?.runningSince) timerStore.set(pauseTimer(timer, Date.now()));
    setRegistering(true);
  }, [timer, minutesValue]);

  // Atalhos de teclado: Espaço (iniciar/pausar/continuar) e R (registrar).
  useEffect(() => {
    if (registering || !exam || !subjects.length) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(target.tagName)) return;
      if (event.code === "Space") {
        event.preventDefault();
        if (!timer) start();
        else if (timer.runningSince) pause();
        else resume();
      } else if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        openRegister();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [registering, exam, subjects.length, timer, start, pause, resume, openRegister]);

  const register = async () => {
    if (submitting || !active || !activeExamId) return;
    const input = {
      examId: activeExamId,
      subjectId: active.subjectId,
      topicId: active.topicId,
      type: active.type,
      minutes: Number(form.minutes),
      ...(active.cycleItemId ? { cycleItemId: active.cycleItemId } : {}),
      ...(form.questions !== "" ? { questions: Number(form.questions) } : {}),
      ...(form.correct !== "" ? { correct: Number(form.correct) } : {}),
      ...(form.note.trim() ? { note: form.note.trim() } : {}),
    };
    const problem = validateSession(input);
    if (problem) return setError(problem);
    if (!isDateKey(form.date) || form.date > today()) return setError("Informe uma data válida até hoje.");

    setSubmitting(true);
    const wasStarted = Boolean(timer);
    const summaryLabel = `${subject?.name ?? "Estudo"} · ${formatDuration(input.minutes)}`;
    try {
      const date = today();
      let payload: Parameters<typeof celebrationStore.show>[0] | null = null;
      update((before) => {
        const after = recordSession(
          before,
          input,
          form.date,
          search.agenda ? { scheduleBlockId: search.agenda } : undefined,
        );
        const events = celebrationsBetween(before, after, date);
        const contractsBefore = new Set(
          dailyContracts(before, activeExamId, date).filter((c) => c.done).map((c) => c.id),
        );
        const contractsDone = dailyContracts(after, activeExamId, date)
          .filter((c) => c.done && !contractsBefore.has(c.id))
          .map((c) => c.title);
        const xp = playerXp(after, date).total;
        payload = {
          xpGained: Math.max(0, xp - playerXp(before, date).total),
          level: levelInfo(xp),
          events,
          contractsDone,
          summary: summaryLabel,
          ...(wasStarted ? { inGame: true, returnTo: "/" as const } : {}),
        };
        return markCelebrationsSeen(after, events.map((e) => e.id));
      });
      timerStore.set(null);
      setBreakEndsAt(null);
      setRegistering(false);
      if (pendingIds.length > 0) {
        await apiFetch("/api/timer/pending/status", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ids: pendingIds, status: "aplicada" }),
        }).catch(() => undefined);
        void queryClient.invalidateQueries({ queryKey: PENDING_TIMER_QUERY_KEY });
      }
      if (payload) celebrationStore.show(payload);
      if (!wasStarted || !payload) await navigate({ to: "/" });
    } finally {
      setSubmitting(false);
    }
  };

  return {
    exam,
    hasSubjects: subjects.length > 0,
    subjects,
    topics: topicLabels,
    subject,
    subjectIndex: Math.max(0, subjectIndex),
    topic,
    active,
    blockNumeral,
    guide,
    elapsedMs: elapsed,
    playerSkin: profile.skin,
    playerHat: profile.hat,
    playerLevel: profile.level,
    clock: timer ? formatClock(elapsed) : "00:00",
    running: Boolean(timer?.runningSince),
    started: Boolean(timer),
    plannedMinutes: active?.plannedMinutes,
    canOpenPomolotl: Boolean(platform.externalTimerLinks && active && exam && subject),
    openInPomolotl: () => {
      if (!platform.externalTimerLinks || !active || !exam || !subject) return;
      const url = buildPomolotlUrl({
        subjectName: subject.name,
        topicName: topic || null,
        examId: activeExamId,
        subjectId: active.subjectId,
        topicId: active.topicId || null,
        cycleItemId: active.cycleItemId ?? null,
      });
      platform.openExternalProtocol(url);
    },
    types: TYPES,
    prefs,
    setPomodoro: (pomodoro: PomodoroMode) => {
      setBreakEndsAt(null);
      timerPrefs.set({ pomodoro });
    },
    toggleSound: () => timerPrefs.set({ sound: !prefs.sound }),
    pomodoroStatus,
    startBreak,
    endBreak: () => setBreakEndsAt(null),
    breakMinutes: preset.breakMinutes,
    changeType: (type: StudyType) => change({ type }),
    changeTopic: (topicId: string) => {
      const nextType =
        !timer && activeExamId && activeSubjectId && topicId
          ? suggestStudyAction(data, activeExamId, activeSubjectId, topicId).type
          : undefined;
      change(nextType ? { topicId, type: nextType } : { topicId });
    },
    changeSubject: (subjectId: string) => {
      const nextTopicId = suggestNextTopic(data, subjectId)?.id ?? "";
      const nextType =
        !timer && activeExamId && nextTopicId
          ? suggestStudyAction(data, activeExamId, subjectId, nextTopicId).type
          : undefined;
      change({
        subjectId,
        subjectName: subjects.find((s) => s.id === subjectId)?.name,
        topicId: nextTopicId,
        ...(nextType ? { type: nextType } : {}),
        cycleItemId: undefined,
        plannedMinutes: undefined,
      });
    },
    addQuickTopic: (name: string, note?: string) => {
      const clean = name.trim();
      if (!activeSubjectId || !clean) return;
      const beforeIds = new Set(data.topics.filter((t) => t.subjectId === activeSubjectId).map((t) => t.id));
      const next = update((d) => addTopic(d, activeSubjectId, clean, undefined, note));
      const created = next.topics.find((t) => t.subjectId === activeSubjectId && !beforeIds.has(t.id));
      if (created) {
        change(!timer ? { topicId: created.id, type: "Teoria" } : { topicId: created.id });
      }
    },
    saveSubjectNote: (note: string) => {
      if (!activeSubjectId) return;
      update((d) => updateSubject(d, activeSubjectId, { note }));
    },
    saveTopicNote: (note: string) => {
      if (!activeTopicId) return;
      update((d) => updateTopicNote(d, activeTopicId, note));
    },
    goFree: () => change({ cycleItemId: undefined, plannedMinutes: undefined }),
    start,
    pause,
    resume,
    confirmingDiscard,
    setConfirmingDiscard,
    discard: () => {
      setConfirmingDiscard(false);
      setBreakEndsAt(null);
      timerStore.set(null);
    },
    form,
    setField: (field: keyof typeof form, value: string) => setForm((f) => ({ ...f, [field]: value })),
    preview,
    error,
    submitting,
    registering,
    setRegistering,
    openRegister,
    register,
  };
}

export type Study = ReturnType<typeof useStudy>;
