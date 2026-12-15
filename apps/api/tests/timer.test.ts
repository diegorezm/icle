import { describe, expect, it } from "vitest";
import { emptyData, startExam } from "@icle/domain";
import { diffData } from "@icle/sync";
import { call, verifiedUser } from "./helpers";

describe("Integração de timer externo (/api/timer/*)", () => {
  it("gerencia ciclo de vida de tokens (criar, listar, limite de 5 e revogar)", async () => {
    const ana = await verifiedUser();

    const createdRes = await call("/api/timer/tokens", {
      cookie: ana.cookie,
      body: { name: "Pomolotl" },
    });
    expect(createdRes.status).toBe(201);
    const created = (await createdRes.json()) as {
      token: string;
      item: { id: string; name: string; tokenPrefix: string; lastUsedAt: number | null };
    };
    expect(created.token.startsWith("icle_tmr_")).toBe(true);
    expect(created.item.name).toBe("Pomolotl");
    expect(created.item.tokenPrefix).toBe(created.token.slice(0, 13));

    const listRes = await call("/api/timer/tokens", { cookie: ana.cookie });
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as { tokens: Array<Record<string, unknown>> };
    expect(listBody.tokens).toHaveLength(1);
    expect(listBody.tokens[0].id).toBe(created.item.id);
    expect(listBody.tokens[0].token).toBeUndefined();
    expect(listBody.tokens[0].tokenHash).toBeUndefined();

    // Cria mais 4 tokens (total 5) e valida que o 6º é rejeitado.
    for (let i = 0; i < 4; i += 1) {
      const res = await call("/api/timer/tokens", {
        cookie: ana.cookie,
        body: { name: `Timer ${i + 2}` },
      });
      expect(res.status).toBe(201);
    }
    const overLimit = await call("/api/timer/tokens", {
      cookie: ana.cookie,
      body: { name: "Excesso" },
    });
    expect(overLimit.status).toBe(422);

    // Revoga o primeiro token e confirma que volta a poder criar.
    const delRes = await call(`/api/timer/tokens/${created.item.id}`, {
      method: "DELETE",
      cookie: ana.cookie,
    });
    expect(delRes.status).toBe(200);

    // Token revogado não funciona mais nas rotas de timer.
    const afterRevoke = await call("/api/timer/next", { bearer: created.token });
    expect(afterRevoke.status).toBe(401);
  });

  it("recebe conclusões com meta, deduplica por idempotency_key e ignora eventos != focus_end", async () => {
    const ana = await verifiedUser();
    const initial = startExam(emptyData(), {
      name: "Concurso TRT",
      hoursPerWeek: 10,
      subjects: [{ name: "Direito Constitucional", topics: ["Controle de Constitucionalidade"] }],
    });
    await call("/api/sync/push", {
      cookie: ana.cookie,
      body: { mutations: diffData(emptyData(), initial) },
    });

    const examId = initial.activeExamId!;
    const subjectId = initial.subjects[0].id;
    const topicId = initial.topics[0].id;
    const cycleItemId = initial.cycle[0].id;

    const tokRes = await call("/api/timer/tokens", {
      cookie: ana.cookie,
      body: { name: "Pomolotl" },
    });
    const { token } = (await tokRes.json()) as { token: string };

    // Evento diferente de focus_end (inclusive com next_phase: null, como no Pomolotl) é ignorado com 200.
    const ignoredRes = await call("/api/timer/completions", {
      bearer: token,
      body: {
        event: "break_start",
        phase: "short_break",
        next_phase: null,
        duration_secs: 300,
        minutes: 5,
        date: "2026-12-15",
      },
    });
    expect(ignoredRes.status).toBe(200);
    expect(await ignoredRes.json()).toEqual({ ignored: true });

    // Conclusão válida com meta + idempotency_key.
    const payload = {
      event: "focus_end",
      phase: "focus",
      next_phase: "short_break",
      duration_secs: 1500,
      minutes: 25,
      date: "2026-12-15",
      sessions_today: 1,
      label: "Direito Constitucional · Controle de Constitucionalidade",
      meta: `exam=${examId}&subject=${subjectId}&topic=${topicId}&cycle=${cycleItemId}`,
      source: "pomolotl",
      idempotency_key: "pomolotl-1765803600000-1",
    };
    const comp1 = await call("/api/timer/completions", { bearer: token, body: payload });
    expect(comp1.status).toBe(201);
    const body1 = (await comp1.json()) as {
      completion: {
        id: string;
        minutes: number;
        examId: string | null;
        subjectId: string | null;
        topicId: string | null;
        cycleItemId: string | null;
      };
    };
    expect(body1.completion.minutes).toBe(25);
    expect(body1.completion.examId).toBe(examId);
    expect(body1.completion.subjectId).toBe(subjectId);
    expect(body1.completion.topicId).toBe(topicId);
    expect(body1.completion.cycleItemId).toBe(cycleItemId);

    // Reenvio com a mesma idempotency_key deduplica.
    const comp2 = await call("/api/timer/completions", { bearer: token, body: payload });
    expect(comp2.status).toBe(200);
    const body2 = (await comp2.json()) as { completion: { id: string } };
    expect(body2.completion.id).toBe(body1.completion.id);

    // Conclusão sem meta usando duration_secs.
    const comp3 = await call("/api/timer/completions", {
      bearer: token,
      body: {
        event: "focus_end",
        duration_secs: 1800,
        date: "2026-12-15",
        label: "Estudo livre",
      },
    });
    expect(comp3.status).toBe(201);

    const pendingRes = await call("/api/timer/pending", { cookie: ana.cookie });
    expect(pendingRes.status).toBe(200);
    const pendingBody = (await pendingRes.json()) as { completions: Array<{ id: string }> };
    expect(pendingBody.completions).toHaveLength(2);

    // Marca a primeira como aplicada.
    const markRes = await call("/api/timer/pending/status", {
      cookie: ana.cookie,
      body: { ids: [body1.completion.id], status: "aplicada" },
    });
    expect(markRes.status).toBe(200);
    expect(await markRes.json()).toEqual({ updated: 1 });

    const pendingAfter = await call("/api/timer/pending", { cookie: ana.cookie });
    expect(((await pendingAfter.json()) as { completions: unknown[] }).completions).toHaveLength(1);
  });

  it("retorna o próximo bloco em GET /api/timer/next com deeplink válido", async () => {
    const ana = await verifiedUser();
    const { token } = (await (
      await call("/api/timer/tokens", { cookie: ana.cookie, body: { name: "Pomolotl" } })
    ).json()) as { token: string };

    // Sem campanha ativa, retorna null.
    const emptyNext = await call("/api/timer/next", { bearer: token });
    expect(emptyNext.status).toBe(200);
    expect(await emptyNext.json()).toEqual({ next: null });

    const initial = startExam(emptyData(), {
      name: "OAB",
      hoursPerWeek: 8,
      subjects: [{ name: "Ética", topics: ["Estatuto"] }],
    });
    await call("/api/sync/push", {
      cookie: ana.cookie,
      body: { mutations: diffData(emptyData(), initial) },
    });

    const nextRes = await call("/api/timer/next", { bearer: token });
    expect(nextRes.status).toBe(200);
    const { next } = (await nextRes.json()) as {
      next: {
        exam: { id: string; name: string };
        cycleItem: { id: string; minutes: number };
        subject: { id: string; name: string };
        topic: { id: string; name: string } | null;
        label: string;
        meta: string;
        deeplink: string;
      };
    };
    expect(next).not.toBeNull();
    expect(next.exam.id).toBe(initial.activeExamId);
    expect(next.subject.name).toBe("Ética");
    expect(next.topic?.name).toBe("Estatuto");
    expect(next.label).toBe("Ética · Estatuto");
    expect(next.meta).toContain(`exam=${initial.activeExamId}`);
    expect(next.deeplink.startsWith("pomolotl://start?label=")).toBe(true);
  });

  it("garante isolamento cross-tenant e separação estrita de autenticação", async () => {
    const ana = await verifiedUser();
    const bia = await verifiedUser();

    const anaExam = startExam(emptyData(), {
      name: "Campanha Ana",
      hoursPerWeek: 6,
      subjects: [{ name: "Português", topics: ["Crase"] }],
    });
    await call("/api/sync/push", {
      cookie: ana.cookie,
      body: { mutations: diffData(emptyData(), anaExam) },
    });

    const biaExam = startExam(emptyData(), {
      name: "Campanha Bia",
      hoursPerWeek: 6,
      subjects: [{ name: "Matemática", topics: ["Logaritmos"] }],
    });
    await call("/api/sync/push", {
      cookie: bia.cookie,
      body: { mutations: diffData(emptyData(), biaExam) },
    });

    const anaTok = (await (
      await call("/api/timer/tokens", { cookie: ana.cookie, body: { name: "Ana Timer" } })
    ).json()) as { token: string; item: { id: string } };

    // 1. Token icle_tmr_* NÃO acessa rotas normais de requireUser.
    for (const path of ["/api/me", "/api/sync/pull?since=0", "/api/proposals", "/api/export"]) {
      const res = await call(path, { bearer: anaTok.token });
      expect(res.status, `Esperava 401 em ${path}`).toBe(401);
    }

    // 2. Bia não lista nem revoga token da Ana.
    const biaTokens = (await (await call("/api/timer/tokens", { cookie: bia.cookie })).json()) as {
      tokens: unknown[];
    };
    expect(biaTokens.tokens).toHaveLength(0);
    const biaRevokeAna = await call(`/api/timer/tokens/${anaTok.item.id}`, {
      method: "DELETE",
      cookie: bia.cookie,
    });
    expect(biaRevokeAna.status).toBe(404);

    // 3. IDs da Bia enviados na meta da Ana são descartados (viram null).
    const compRes = await call("/api/timer/completions", {
      bearer: anaTok.token,
      body: {
        event: "focus_end",
        minutes: 25,
        date: "2026-12-15",
        meta: `exam=${biaExam.activeExamId}&subject=${biaExam.subjects[0].id}&topic=${biaExam.topics[0].id}&cycle=${biaExam.cycle[0].id}`,
      },
    });
    expect(compRes.status).toBe(201);
    const { completion } = (await compRes.json()) as {
      completion: {
        id: string;
        examId: string | null;
        subjectId: string | null;
        topicId: string | null;
        cycleItemId: string | null;
      };
    };
    expect(completion.examId).toBeNull();
    expect(completion.subjectId).toBeNull();
    expect(completion.topicId).toBeNull();
    expect(completion.cycleItemId).toBeNull();

    // 4. Bia não lista nem altera status da pendência da Ana.
    const biaPending = (await (await call("/api/timer/pending", { cookie: bia.cookie })).json()) as {
      completions: unknown[];
    };
    expect(biaPending.completions).toHaveLength(0);

    const biaMutateAna = await call("/api/timer/pending/status", {
      cookie: bia.cookie,
      body: { ids: [completion.id], status: "descartada" },
    });
    expect(biaMutateAna.status).toBe(200);
    expect(await biaMutateAna.json()).toEqual({ updated: 0 });

    // Pendência da Ana continua intacta.
    const anaPending = (await (await call("/api/timer/pending", { cookie: ana.cookie })).json()) as {
      completions: Array<{ id: string }>;
    };
    expect(anaPending.completions).toHaveLength(1);
    expect(anaPending.completions[0].id).toBe(completion.id);
  });
});
