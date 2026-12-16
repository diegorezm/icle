import { describe, expect, it } from "vitest";
import {
  addScheduleBlock,
  autoFillWeekSchedule,
  clearPastPendingSchedule,
  copyWeekSchedule,
  deleteScheduleBlock,
  deleteSession,
  emptyData,
  EXAMPLE_EXAM,
  formatStartMinute,
  moveScheduleBlock,
  parseStartMinute,
  recordSession,
  removeExam,
  removeSubject,
  replaceScheduleRange,
  scheduleForRange,
  startExam,
  updateScheduleBlock,
} from "../src";

function seeded() {
  const data = startExam(emptyData(), EXAMPLE_EXAM);
  const examId = data.activeExamId!;
  const subject = data.subjects.find((s) => s.examId === examId)!;
  const topic = data.topics.find((t) => t.subjectId === subject.id)!;
  const cycleItem = data.cycle.find((c) => c.examId === examId)!;
  return { data, examId, subject, topic, cycleItem };
}

describe("agenda de blocos (schedule)", () => {
  it("formata e interpreta horários HH:MM", () => {
    expect(formatStartMinute(8 * 60 + 30)).toBe("08:30");
    expect(parseStartMinute("08:30")).toBe(510);
    expect(parseStartMinute("24:00")).toBeNull();
    expect(parseStartMinute("invalido")).toBeNull();
  });

  it("adiciona, move, atualiza e remove blocos com snap em 15 minutos", () => {
    const { data, examId, subject, cycleItem } = seeded();
    const withBlock = addScheduleBlock(data, {
      examId,
      date: "2026-12-16",
      startMinute: 8 * 60 + 7,
      durationMinutes: 52,
      kind: "cycle",
      subjectId: subject.id,
      cycleItemId: cycleItem.id,
    });
    expect(withBlock.scheduleBlocks).toHaveLength(1);
    const block = withBlock.scheduleBlocks[0];
    expect(block.startMinute).toBe(8 * 60);
    expect(block.durationMinutes).toBe(45);

    const moved = moveScheduleBlock(withBlock, block.id, {
      date: "2026-12-17",
      startMinute: 19 * 60 + 15,
      durationMinutes: 60,
    });
    expect(moved.scheduleBlocks[0].date).toBe("2026-12-17");
    expect(moved.scheduleBlocks[0].startMinute).toBe(19 * 60 + 15);
    expect(moved.scheduleBlocks[0].durationMinutes).toBe(60);

    const patched = updateScheduleBlock(moved, block.id, { title: "Foco extra", note: "Cap. 3" });
    expect(patched.scheduleBlocks[0].title).toBe("Foco extra");
    expect(patched.scheduleBlocks[0].note).toBe("Cap. 3");

    const removed = deleteScheduleBlock(patched, block.id);
    expect(removed.scheduleBlocks).toHaveLength(0);
  });

  it("vincula bloco concluído a recordSession e reabre ao chamar deleteSession", () => {
    const { data, examId, subject, topic, cycleItem } = seeded();
    const planned = addScheduleBlock(data, {
      examId,
      date: "2026-12-16",
      startMinute: 480,
      durationMinutes: 50,
      kind: "cycle",
      subjectId: subject.id,
      topicId: topic.id,
      cycleItemId: cycleItem.id,
    });
    const blockId = planned.scheduleBlocks[0].id;

    const done = recordSession(
      planned,
      {
        examId,
        subjectId: subject.id,
        topicId: topic.id,
        cycleItemId: cycleItem.id,
        type: "Teoria",
        minutes: 50,
      },
      "2026-12-16",
      { scheduleBlockId: blockId },
    );
    const sessionId = done.sessions[0].id;
    expect(done.scheduleBlocks[0].completedBySessionId).toBe(sessionId);

    // replaceScheduleRange preserva blocos já concluídos no período
    const replaced = replaceScheduleRange(done, examId, "2026-12-14", "2026-12-20", [
      { date: "2026-12-18", startMinute: 19 * 60, durationMinutes: 30, kind: "review", title: "Revisões" },
    ]);
    expect(replaced.scheduleBlocks).toHaveLength(2);
    expect(replaced.scheduleBlocks.some((b) => b.id === blockId && b.completedBySessionId === sessionId)).toBe(true);

    // Excluir a sessão desfaz completedBySessionId
    const undone = deleteSession(done, sessionId);
    expect(undone.scheduleBlocks[0].completedBySessionId).toBeUndefined();
  });

  it("auto-preenche, copia semana anterior e limpa pendentes passados", () => {
    const { data, examId } = seeded();
    const filled = autoFillWeekSchedule(data, examId, "2026-12-14", "2026-12-16");
    const range = scheduleForRange(filled, examId, "2026-12-14", "2026-12-20");
    expect(range.length).toBeGreaterThan(0);
    expect(range.every((b) => b.date >= "2026-12-16")).toBe(true);

    const copied = copyWeekSchedule(filled, examId, "2026-12-14", "2026-12-21");
    const nextRange = scheduleForRange(copied, examId, "2026-12-21", "2026-12-27");
    expect(nextRange.length).toBe(range.length);

    const cleaned = clearPastPendingSchedule(filled, examId, "2026-12-18");
    expect(cleaned.scheduleBlocks.every((b) => b.date >= "2026-12-18")).toBe(true);
  });

  it("limpa blocos planejados ao remover matéria ou campanha", () => {
    const { data, examId, subject } = seeded();
    const withBlock = addScheduleBlock(data, {
      examId,
      date: "2026-12-16",
      startMinute: 480,
      durationMinutes: 45,
      kind: "cycle",
      subjectId: subject.id,
    });
    expect(removeSubject(withBlock, subject.id).scheduleBlocks).toHaveLength(0);
    expect(removeExam(withBlock, examId).scheduleBlocks).toHaveLength(0);
  });
});
