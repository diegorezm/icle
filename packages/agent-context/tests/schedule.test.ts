import { describe, expect, it } from "vitest";
import { emptyData, EXAMPLE_EXAM, recordSession, startExam } from "@icle/domain";
import {
  applyScheduleChanges,
  buildStudyContext,
  organizeWeekTask,
  parseTaskResponse,
  previewChanges,
  renderPrompt,
} from "../src";

function seeded() {
  const data = startExam(emptyData(), EXAMPLE_EXAM);
  const examId = data.activeExamId!;
  const subject = data.subjects.find((s) => s.examId === examId)!;
  const topic = data.topics.find((t) => t.subjectId === subject.id)!;
  return { data, examId, subject, topic };
}

describe("agenda no agent-context", () => {
  it("inclui schedule no StudyContext e aplica operações de agenda", () => {
    const { data, examId, subject } = seeded();
    const { data: added, summaries } = applyScheduleChanges(data, examId, [
      {
        op: "addScheduleBlock",
        date: "2026-12-16",
        start: "08:00",
        durationMinutes: 50,
        kind: "cycle",
        subject: subject.name,
      },
      {
        op: "addScheduleBlock",
        date: "2026-12-16",
        start: "19:00",
        durationMinutes: 30,
        kind: "review",
        title: "Revisões vencidas",
      },
    ]);
    expect(summaries).toHaveLength(2);
    expect(added.scheduleBlocks).toHaveLength(2);

    const ctx = buildStudyContext(added, examId, { date: "2026-12-16" });
    expect(ctx.schedule?.weekStart).toBe("2026-12-14");
    expect(ctx.schedule?.blocks).toHaveLength(2);
    expect(ctx.schedule?.blocks[0].start).toBe("08:00");
    expect(ctx.schedule?.blocks[0].subject).toBe(subject.name);

    const moved = applyScheduleChanges(added, examId, [
      {
        op: "moveScheduleBlock",
        fromDate: "2026-12-16",
        fromStart: "08:00",
        date: "2026-12-17",
        start: "09:30",
        durationMinutes: 60,
      },
    ]);
    expect(moved.data.scheduleBlocks[0].date).toBe("2026-12-17");
    expect(moved.data.scheduleBlocks[0].startMinute).toBe(9 * 60 + 30);

    const previews = previewChanges(moved.data, examId, [
      {
        op: "setWeekSchedule",
        fromDate: "2026-12-14",
        toDate: "2026-12-20",
        blocks: [
          { date: "2026-12-18", start: "08:00", durationMinutes: 45, kind: "cycle", subject: subject.name },
        ],
      },
    ]);
    expect(previews[0].title).toContain("Agenda");
  });

  it("impede mover ou remover bloco já concluído", () => {
    const { data, examId, subject, topic } = seeded();
    const { data: withBlock } = applyScheduleChanges(data, examId, [
      {
        op: "addScheduleBlock",
        date: "2026-12-16",
        start: "08:00",
        durationMinutes: 50,
        kind: "cycle",
        subject: subject.name,
      },
    ]);
    const blockId = withBlock.scheduleBlocks[0].id;
    const done = recordSession(
      withBlock,
      { examId, subjectId: subject.id, topicId: topic.id, type: "Teoria", minutes: 50 },
      "2026-12-16",
      { scheduleBlockId: blockId },
    );
    expect(() =>
      applyScheduleChanges(done, examId, [
        { op: "removeScheduleBlock", blockId },
      ]),
    ).toThrow(/concluído/);
  });

  it("gera prompt e valida resposta da tarefa organizar-agenda", () => {
    const { data, examId, subject } = seeded();
    const prompt = renderPrompt(organizeWeekTask, data, examId);
    expect(prompt).toContain("Organizar agenda da semana");
    const parsed = parseTaskResponse(
      organizeWeekTask,
      `\`\`\`json\n${JSON.stringify({
        summary: "Semana organizada.",
        recommendations: ["Comece cedo."],
        changes: [
          {
            op: "addScheduleBlock",
            date: "2026-12-16",
            start: "08:00",
            durationMinutes: 45,
            kind: "cycle",
            subject: subject.name,
          },
        ],
      })}\n\`\`\``,
    );
    expect(parsed.changes).toHaveLength(1);
  });
});
