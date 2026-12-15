import {
  celebrationsBetween,
  dailyContracts,
  levelInfo,
  markCelebrationsSeen,
  playerXp,
  recordSession,
  suggestStudyAction,
  today,
} from "@icle/domain";
import { Badge, Button, Notice, Sheet } from "@icle/ui";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { celebrationStore } from "../celebrations/celebrationStore";
import { useStoreActions, useStudyData } from "../store/useStore";
import { relativeDay } from "../utils/format";
import type { PendingCompletionGroup } from "./pendingCompletions";
import { usePendingCompletions } from "./usePendingCompletions";

export function PendingCompletionsCard() {
  const data = useStudyData();
  const { update } = useStoreActions();
  const navigate = useNavigate();
  const { groups, markStatus, isUpdating } = usePendingCompletions();
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  if (groups.length === 0) return null;

  const currentDay = today();

  const resolveTitle = (group: PendingCompletionGroup) => {
    const subject = group.subjectId ? data.subjects.find((s) => s.id === group.subjectId) : undefined;
    const topic = group.topicId ? data.topics.find((t) => t.id === group.topicId) : undefined;
    if (subject && topic) return `${subject.name} · ${topic.name}`;
    if (subject) return subject.name;
    return group.label ?? "Estudo no timer";
  };

  const canQuickConfirm = (group: PendingCompletionGroup) =>
    Boolean(
      group.examId &&
        group.subjectId &&
        group.topicId &&
        data.exams.some((e) => e.id === group.examId) &&
        data.subjects.some((s) => s.id === group.subjectId) &&
        data.topics.some((t) => t.id === group.topicId),
    );

  const handleConfirm = async (group: PendingCompletionGroup) => {
    if (!group.examId || !group.subjectId || !group.topicId || busyKey) return;
    setError("");
    setBusyKey(group.key);
    try {
      const examId = group.examId;
      const subjectId = group.subjectId;
      const topicId = group.topicId;
      const suggestedType = suggestStudyAction(data, examId, subjectId, topicId).type;
      await markStatus(group.ids, "aplicada");

      let payload: Parameters<typeof celebrationStore.show>[0] | null = null;

      update((before) => {
        const after = recordSession(
          before,
          {
            examId,
            subjectId,
            topicId,
            type: suggestedType,
            minutes: Math.min(480, Math.max(1, group.minutes)),
            ...(group.cycleItemId ? { cycleItemId: group.cycleItemId } : {}),
          },
          group.date,
        );
        const events = celebrationsBetween(before, after, currentDay);
        const contractsBefore = new Set(
          dailyContracts(before, examId, currentDay).filter((c) => c.done).map((c) => c.id),
        );
        const contractsDone = dailyContracts(after, examId, currentDay)
          .filter((c) => c.done && !contractsBefore.has(c.id))
          .map((c) => c.title);
        const xp = playerXp(after, currentDay).total;
        payload = {
          xpGained: Math.max(0, xp - playerXp(before, currentDay).total),
          level: levelInfo(xp),
          events,
          contractsDone,
        };
        return markCelebrationsSeen(after, events.map((e) => e.id));
      });

      if (payload) celebrationStore.show(payload);
    } catch {
      setError("Não deu para confirmar esta sessão agora. Tente de novo.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleAdjust = (group: PendingCompletionGroup) => {
    void navigate({
      to: "/estudar",
      search: {
        ...(group.cycleItemId ? { bloco: group.cycleItemId } : {}),
        ...(group.topicId ? { assunto: group.topicId } : {}),
        minutos: String(group.minutes),
        data: group.date,
        pendentes: group.ids.join(","),
      },
    });
  };

  const handleDiscard = async (group: PendingCompletionGroup) => {
    if (busyKey) return;
    setError("");
    setBusyKey(group.key);
    try {
      await markStatus(group.ids, "descartada");
    } catch {
      setError("Não deu para descartar esta sessão agora.");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <Sheet title="Sessões do timer" tone="teal" ribbonSize="sm" className="pt-[26px]">
      <div className="flex flex-col gap-3">
        {error && <Notice tone="error">{error}</Notice>}
        {groups.map((group) => {
          const pomodorosLabel = group.count === 1 ? "1 pomodoro" : `${group.count} pomodoros`;
          const dateLabel = group.date === currentDay ? "Hoje" : relativeDay(group.date);
          const disabled = isUpdating || busyKey === group.key;
          return (
            <div
              key={group.key}
              className="flex flex-col gap-2 rounded-control border-2 border-rule bg-paper-sunken p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-ink">{resolveTitle(group)}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
                  <Badge active>
                    {group.minutes} min · {pomodorosLabel}
                  </Badge>
                  <span>{dateLabel}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {canQuickConfirm(group) && (
                  <Button disabled={disabled} onClick={() => void handleConfirm(group)}>
                    Confirmar
                  </Button>
                )}
                <Button variant="quiet" disabled={disabled} onClick={() => handleAdjust(group)}>
                  Ajustar
                </Button>
                <Button variant="quiet" disabled={disabled} onClick={() => void handleDiscard(group)}>
                  Descartar
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
