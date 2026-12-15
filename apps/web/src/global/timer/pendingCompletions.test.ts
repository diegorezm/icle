import { describe, expect, it } from "vitest";
import {
  buildPomolotlUrl,
  groupPendingCompletions,
  type PendingCompletion,
} from "./pendingCompletions";

const baseItem = (overrides: Partial<PendingCompletion>): PendingCompletion => ({
  id: "1",
  minutes: 25,
  date: "2026-12-15",
  label: "Português · Crase",
  examId: "exam-1",
  subjectId: "subj-1",
  topicId: "topic-1",
  cycleItemId: "cycle-1",
  source: "pomolotl",
  idempotencyKey: null,
  status: "pendente",
  createdAt: 1000,
  expiresAt: 2000,
  ...overrides,
});

describe("pendingCompletions", () => {
  it("agrupa pendências do mesmo dia e bloco somando minutos", () => {
    const groups = groupPendingCompletions([
      baseItem({ id: "a", minutes: 25 }),
      baseItem({ id: "b", minutes: 25 }),
      baseItem({ id: "c", date: "2026-12-14", minutes: 30 }),
      baseItem({
        id: "d",
        minutes: 20,
        cycleItemId: null,
        topicId: null,
        label: "Estudo livre",
      }),
    ]);

    expect(groups).toHaveLength(3);
    expect(groups[0]).toMatchObject({
      ids: ["a", "b"],
      minutes: 50,
      count: 2,
      date: "2026-12-15",
    });
    expect(groups[1]).toMatchObject({
      ids: ["c"],
      minutes: 30,
      count: 1,
      date: "2026-12-14",
    });
    expect(groups[2]).toMatchObject({
      ids: ["d"],
      minutes: 20,
      count: 1,
      label: "Estudo livre",
    });
  });

  it("gera URL pomolotl://start conforme contrato", () => {
    const url = buildPomolotlUrl({
      subjectName: "Direito Constitucional",
      topicName: "Controle de Constitucionalidade",
      examId: "e1",
      subjectId: "s1",
      topicId: "t1",
      cycleItemId: "c1",
    });
    expect(url).toBe(
      "pomolotl://start?label=Direito%20Constitucional%20%C2%B7%20Controle%20de%20Constitucionalidade&meta=exam%3De1%26subject%3Ds1%26topic%3Dt1%26cycle%3Dc1",
    );

    const freeUrl = buildPomolotlUrl({
      subjectName: "Português",
      examId: "e1",
      subjectId: "s1",
    });
    expect(freeUrl).toBe("pomolotl://start?label=Portugu%C3%AAs&meta=exam%3De1%26subject%3Ds1");
  });
});
