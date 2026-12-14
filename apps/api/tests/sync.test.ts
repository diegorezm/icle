import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { type AppData, emptyData, startExam, uid } from "@icle/domain";
import {
  dataFromRows,
  diffData,
  type Mutation,
  type PullResponse,
  type PushResponse,
  type SyncNotice,
} from "@icle/sync";
import { app } from "../src/index";
import { call, verifiedUser } from "./helpers";

const exam = (data: AppData = emptyData()) =>
  startExam(data, {
    name: "TRT",
    hoursPerWeek: 10,
    subjects: [{ name: "Português", topics: ["Crase", "Concordância"] }],
  });

async function push(cookie: string, mutations: Mutation[]) {
  const response = await call("/api/sync/push", { body: { mutations }, cookie });
  return { status: response.status, body: (await response.json()) as PushResponse };
}

async function pullAll(cookie: string, since = 0) {
  const response = await call(`/api/sync/pull?since=${since}`, { cookie });
  return (await response.json()) as PullResponse;
}

describe("sync: push e pull", () => {
  it("faz ida e volta e reconstrói os mesmos dados em outro aparelho", async () => {
    const { cookie } = await verifiedUser();
    const data = exam();
    const { body } = await push(cookie, diffData(emptyData(), data));
    expect(body.rejected).toEqual([]);
    expect(body.version).toBe(body.accepted.length);

    const pulled = await pullAll(cookie);
    const rebuilt = dataFromRows(pulled.changes);
    expect(rebuilt.activeExamId).toBe(data.activeExamId);
    expect(rebuilt.exams).toEqual(data.exams);
    expect(new Set(rebuilt.topics.map((t) => t.id))).toEqual(new Set(data.topics.map((t) => t.id)));
    expect(pulled.version).toBe(body.version);
    expect((await pullAll(cookie, pulled.version)).changes).toEqual([]);
  });

  it("reenviar o mesmo lote não aplica de novo", async () => {
    const { cookie } = await verifiedUser();
    const mutations = diffData(emptyData(), exam());
    const first = await push(cookie, mutations);
    const second = await push(cookie, mutations);
    expect(second.body.accepted).toHaveLength(mutations.length);
    expect(second.body.version).toBe(first.body.version);
  });

  it("propaga exclusões e limpa campos opcionais", async () => {
    const { cookie } = await verifiedUser();
    const data = exam();
    await push(cookie, diffData(emptyData(), data));
    const topic = data.topics[0];
    const withBoard = { ...data, exams: data.exams.map((e) => ({ ...e, board: "FCC" })) };
    const { body: v1 } = await push(cookie, diffData(data, withBoard));
    const without: AppData = {
      ...withBoard,
      exams: data.exams,
      topics: data.topics.filter((t) => t.id !== topic.id),
    };
    const { body: v2 } = await push(cookie, diffData(withBoard, without));

    const changes = (await pullAll(cookie, v1.version - 1)).changes;
    const deleted = changes.find((c) => c.row.id === topic.id);
    expect(deleted?.deleted).toBe(true);
    const rebuilt = dataFromRows((await pullAll(cookie)).changes);
    expect(rebuilt.topics.map((t) => t.id)).not.toContain(topic.id);
    expect(rebuilt.exams[0].board).toBeUndefined();
    expect(v2.version).toBeGreaterThan(v1.version);
  });

  it("dois aparelhos: vence a última escrita que chega", async () => {
    const { cookie } = await verifiedUser();
    const data = exam();
    await push(cookie, diffData(emptyData(), data));
    const rename = (name: string) => ({ ...data, exams: data.exams.map((e) => ({ ...e, name })) });
    const fromA = diffData(data, rename("A"));
    const fromB = diffData(data, rename("B"));
    await push(cookie, fromB);
    await push(cookie, fromA);
    const rebuilt = dataFromRows((await pullAll(cookie)).changes);
    expect(rebuilt.exams[0].name).toBe("A");
  });

  it("recusa mutação inválida com o motivo e aplica o resto", async () => {
    const { cookie } = await verifiedUser();
    const good = diffData(emptyData(), exam());
    const bad: Mutation = {
      id: uid(),
      table: "studySessions",
      op: "upsert",
      rowId: "s1",
      row: { id: "s1", minutes: -5 } as never,
    };
    const { status, body } = await push(cookie, [...good, bad]);
    expect(status).toBe(200);
    expect(body.accepted).toHaveLength(good.length);
    expect(body.rejected).toEqual([{ id: bad.id, reason: expect.stringContaining("Dado inválido") }]);
  });

  it("pagina o pull", async () => {
    const { cookie, userId } = await verifiedUser();
    const { syncData } = await import("../src/data/sync");
    const { createDb } = await import("@icle/db");
    await push(cookie, diffData(emptyData(), exam()));
    const data = syncData(createDb(env.DB), userId);
    const first = await data.pull(0, 2);
    expect(first.changes).toHaveLength(2);
    expect(first.hasMore).toBe(true);
    const rest = await data.pull(first.version, 100);
    expect(rest.hasMore).toBe(false);
    expect(rest.changes[0].version).toBe(first.version + 1);
  });

  it("recusa lote com formato errado e exige sessão", async () => {
    const { cookie } = await verifiedUser();
    const response = await call("/api/sync/push", { body: { nada: true }, cookie });
    expect(response.status).toBe(400);
    expect((await call("/api/sync/pull?since=0")).status).toBe(401);
    expect((await call("/api/sync/push", { body: { mutations: [] } })).status).toBe(401);
  });

  it("suporta lote com mais de 100 mutações sem estourar o limite de parâmetros do D1", async () => {
    const { cookie } = await verifiedUser();
    const base = exam();
    const subjectId = base.subjects[0].id;
    const many: AppData = {
      ...base,
      topics: Array.from({ length: 140 }, (_, i) => ({
        id: uid(),
        subjectId,
        name: `Assunto ${i}`,
        position: i,
      })),
    };
    const mutations = diffData(emptyData(), many);
    expect(mutations.length).toBeGreaterThan(140);
    const { status, body } = await push(cookie, mutations);
    expect(status).toBe(200);
    expect(body.rejected).toEqual([]);
    expect(body.accepted).toHaveLength(mutations.length);
    const rebuilt = dataFromRows((await pullAll(cookie)).changes);
    expect(rebuilt.topics).toHaveLength(140);
  });

  it("lotes idênticos enviados em paralelo não aplicam duas vezes", async () => {
    const { cookie } = await verifiedUser();
    const mutations = diffData(emptyData(), exam());
    const [a, b] = await Promise.all([push(cookie, mutations), push(cookie, mutations)]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(a.body.accepted).toHaveLength(mutations.length);
    expect(b.body.accepted).toHaveLength(mutations.length);
    expect(Math.max(a.body.version, b.body.version)).toBe(mutations.length);
  });

  it("recusa exclusão de userSettings, datas impossíveis, acertos acima das questões e ciclo em parentId", async () => {
    const { cookie } = await verifiedUser();
    const data = exam();
    const subjectId = data.subjects[0].id;
    const topicId = data.topics[0].id;
    const examId = data.exams[0].id;
    const bad: Mutation[] = [
      { id: uid(), table: "userSettings", op: "delete", rowId: "me" },
      {
        id: uid(),
        table: "topics",
        op: "upsert",
        rowId: topicId,
        row: { id: topicId, subjectId, parentId: topicId, name: "Ciclo", position: 0 },
      },
      {
        id: uid(),
        table: "studySessions",
        op: "upsert",
        rowId: "s-data",
        row: { id: "s-data", examId, subjectId, topicId, type: "Teoria", minutes: 30, date: "2026-02-30" },
      },
      {
        id: uid(),
        table: "studySessions",
        op: "upsert",
        rowId: "s-acertos",
        row: { id: "s-acertos", examId, subjectId, topicId, type: "Questões", minutes: 30, date: "2026-11-12", questions: 5, correct: 8 },
      },
    ];
    const { status, body } = await push(cookie, bad);
    expect(status).toBe(200);
    expect(body.accepted).toEqual([]);
    expect(body.rejected).toHaveLength(4);
  });
});

describe("sync: isolamento entre usuários", () => {
  it("não deixa alterar nem excluir linha de outro usuário pelo id", async () => {
    const ana = await verifiedUser();
    const bia = await verifiedUser();
    const data = exam();
    await push(ana.cookie, diffData(emptyData(), data));
    const examId = data.exams[0].id;

    const hijack = diffData(data, { ...data, exams: data.exams.map((e) => ({ ...e, name: "Roubado" })) });
    const { body } = await push(bia.cookie, hijack);
    expect(body.rejected[0].reason).toMatch(/outra conta/);
    const remove: Mutation = { id: uid(), table: "exams", op: "delete", rowId: examId };
    await push(bia.cookie, [remove]);

    const anaData = dataFromRows((await pullAll(ana.cookie)).changes);
    expect(anaData.exams[0].name).toBe("TRT");
    expect((await pullAll(bia.cookie)).changes.some((c) => c.row.id === examId)).toBe(false);
  });

  it("o pull só devolve linhas do próprio usuário", async () => {
    const ana = await verifiedUser();
    const bia = await verifiedUser();
    await push(ana.cookie, diffData(emptyData(), exam()));
    const biaData = exam();
    await push(bia.cookie, diffData(emptyData(), biaData));
    const ids = new Set((await pullAll(bia.cookie)).changes.map((c) => c.row.id));
    for (const topic of biaData.topics) expect(ids.has(topic.id)).toBe(true);
    expect(ids.size).toBe(diffData(emptyData(), biaData).length);
  });
});

describe("sync: avisos em tempo real", () => {
  it("avisa o aparelho conectado quando outro grava", async () => {
    const { cookie } = await verifiedUser();
    const response = await app.fetch(
      new Request(`${env.APP_URL}/api/sync/ws`, {
        headers: { upgrade: "websocket", cookie, origin: env.APP_URL },
      }),
      env,
      { waitUntil: () => undefined, passThroughOnException: () => undefined, props: {} } as never,
    );
    expect(response.status).toBe(101);
    const socket = response.webSocket!;
    socket.accept();
    const notice = new Promise<SyncNotice>((resolve) =>
      socket.addEventListener("message", (event) => resolve(JSON.parse(event.data as string))),
    );
    const { body } = await push(cookie, diffData(emptyData(), exam()));
    expect(await notice).toEqual({ type: "version", version: body.version });
    socket.close();
  });

  it("recusa WebSocket de origem desconhecida e aceita alias de PR em preview", async () => {
    const { cookie } = await verifiedUser();
    const response = await app.fetch(
      new Request(`${env.APP_URL}/api/sync/ws`, {
        headers: { upgrade: "websocket", cookie, origin: "https://site-estranho.com" },
      }),
      env,
      { waitUntil: () => undefined, passThroughOnException: () => undefined, props: {} } as never,
    );
    expect(response.status).toBe(403);

    const { ticket } = (await (await call("/api/sync/ws-ticket", { method: "POST", cookie })).json()) as {
      ticket: string;
    };
    const previewEnv = { ...env, APP_URL: "https://icle-preview.workers.dev" };
    const prOk = await app.fetch(
      new Request(`https://pr-42-icle-preview.workers.dev/api/sync/ws?ticket=${encodeURIComponent(ticket)}`, {
        headers: { upgrade: "websocket", origin: "https://pr-42-icle-preview.workers.dev" },
      }),
      previewEnv,
      { waitUntil: () => undefined, passThroughOnException: () => undefined, props: {} } as never,
    );
    expect(prOk.status).toBe(101);
    prOk.webSocket?.accept();
    prOk.webSocket?.close();

    const prFake = await app.fetch(
      new Request(`https://evil-icle-preview.workers.dev/api/sync/ws?ticket=${encodeURIComponent(ticket)}`, {
        headers: { upgrade: "websocket", origin: "https://evil-icle-preview.workers.dev" },
      }),
      previewEnv,
      { waitUntil: () => undefined, passThroughOnException: () => undefined, props: {} } as never,
    );
    expect(prFake.status).toBe(403);
  });

  it("autentica WebSocket via ticket efêmero (POST /api/sync/ws-ticket) e recusa ticket adulterado", async () => {
    const { cookie } = await verifiedUser();
    const issued = await call("/api/sync/ws-ticket", { method: "POST", cookie });
    expect(issued.status).toBe(200);
    const { ticket } = (await issued.json()) as { ticket: string };
    expect(ticket).toBeTruthy();

    const ok = await app.fetch(
      new Request(`${env.APP_URL}/api/sync/ws?ticket=${encodeURIComponent(ticket)}`, {
        headers: { upgrade: "websocket", origin: env.APP_URL },
      }),
      env,
      { waitUntil: () => undefined, passThroughOnException: () => undefined, props: {} } as never,
    );
    expect(ok.status).toBe(101);
    ok.webSocket?.accept();
    ok.webSocket?.close();

    const bad = await app.fetch(
      new Request(`${env.APP_URL}/api/sync/ws?ticket=${encodeURIComponent(`${ticket}x`)}`, {
        headers: { upgrade: "websocket", origin: env.APP_URL },
      }),
      env,
      { waitUntil: () => undefined, passThroughOnException: () => undefined, props: {} } as never,
    );
    expect(bad.status).toBe(401);
  });

  it("housekeeping remove sessões, mutações antigas e propostas expiradas", async () => {
    const { createDb } = await import("@icle/db");
    const { runHousekeeping } = await import("../src/data/cleanup");
    const { userId } = await verifiedUser();
    const now = Date.now();
    await env.DB.prepare("insert into sync_mutations (user_id, mutation_id, applied_at) values (?, 'old-m', ?)")
      .bind(userId, now - 40 * 86_400_000)
      .run();
    await env.DB.prepare(
      "insert into proposals (id, user_id, exam_id, source, author, reason, payload, status, created_at, expires_at) values ('old-p', ?, 'e1', 'colar', 'IA', 'x', '{}', 'pendente', ?, ?)",
    )
      .bind(userId, now - 10 * 86_400_000, now - 1000)
      .run();
    await runHousekeeping(createDb(env.DB), now);
    expect(await env.DB.prepare("select 1 from sync_mutations where mutation_id = 'old-m'").first()).toBeNull();
    expect(await env.DB.prepare("select 1 from proposals where id = 'old-p'").first()).toBeNull();
  });
});
