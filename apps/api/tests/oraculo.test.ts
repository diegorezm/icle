import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { emptyData, startExam } from "@icle/domain";
import { diffData } from "@icle/sync";
import worker from "../src/index";
import { call, verifiedUser } from "./helpers";

const ORIGIN = env.APP_URL;
const REDIRECT = "http://localhost:9999/callback";

let oauthClientCounter = 0;
async function fetchWorker(path: string, init: RequestInit = {}, ip?: string) {
  const ctx = createExecutionContext();
  // Uma requisição de verdade sempre traz Host; a montada à mão, não.
  const headers = new Headers(init.headers);
  headers.set("host", new URL(ORIGIN).host);
  if (ip) headers.set("cf-connecting-ip", ip);
  const request = new Request(`${ORIGIN}${path}`, { redirect: "manual", ...init, headers });
  const response = await worker.fetch(request, env, ctx);
  await waitOnExecutionContext(ctx);
  return response;
}

const b64url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const cookieHeader = (...responses: Response[]) =>
  responses
    .flatMap((r) => r.headers.getSetCookie())
    .map((c) => c.split(";")[0])
    .join("; ");

async function studentWithExam() {
  const student = await verifiedUser();
  const data = startExam(emptyData(), {
    name: "TRT",
    hoursPerWeek: 10,
    subjects: [{ name: "Português", topics: ["Crase"] }, { name: "Informática" }],
  });
  await call("/api/sync/push", { body: { mutations: diffData(emptyData(), data) }, cookie: student.cookie });
  return student;
}

function consentHandleFrom(response: Response): string {
  const consentUrl = new URL(response.headers.get("location")!, ORIGIN);
  expect(consentUrl.pathname).toBe("/conectar-ia");
  // Handle trafega no fragmento (#handle=...) e nunca em query string.
  expect(consentUrl.search).toBe("");
  const handle = new URLSearchParams(consentUrl.hash.replace(/^#/, "")).get("handle");
  expect(handle).toBeTruthy();
  return handle!;
}

/** Faz o fluxo OAuth inteiro como um cliente MCP faria e devolve o token. */
async function connect(cookie: string, clientName = "Claude") {
  const ip = `203.0.113.${++oauthClientCounter}`;
  const registered = await fetchWorker(
    "/oauth/register",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ redirect_uris: [REDIRECT], client_name: clientName, token_endpoint_auth_method: "none" }),
    },
    ip,
  );
  expect(registered.status).toBe(201);
  const { client_id } = (await registered.json()) as { client_id: string };

  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const query = new URLSearchParams({
    response_type: "code",
    client_id,
    redirect_uri: REDIRECT,
    scope: "estudo:ler estudo:propor",
    state: "estado-123",
    code_challenge: challenge,
    code_challenge_method: "S256",
    resource: `${ORIGIN}/mcp`,
  });

  const anonymous = await fetchWorker(`/authorize?${query}`, {}, ip);
  expect(anonymous.status).toBe(302);
  expect(anonymous.headers.get("location")).toMatch(/^\/entrar\?volta=/);

  const authorize = await fetchWorker(`/authorize?${query}`, { headers: { cookie } }, ip);
  expect(authorize.status).toBe(302);
  const handle = consentHandleFrom(authorize);

  const info = await fetchWorker(
    "/oauth/consent/info",
    {
      method: "POST",
      headers: { "content-type": "application/json", cookie, origin: ORIGIN },
      body: JSON.stringify({ handle }),
    },
    ip,
  );
  expect(info.status).toBe(200);
  expect(await info.json()).toMatchObject({
    cliente: clientName,
    escopos: ["estudo:ler", "estudo:propor"],
  });

  const consent = await fetchWorker(
    "/oauth/consent",
    {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `${cookie}; ${cookieHeader(authorize)}`, origin: ORIGIN },
      body: JSON.stringify({ handle, decision: "permitir" }),
    },
    ip,
  );
  expect(consent.status).toBe(200);
  const { redirectTo } = (await consent.json()) as { redirectTo: string };
  const back = new URL(redirectTo);
  expect(back.searchParams.get("state")).toBe("estado-123");

  const token = await fetchWorker(
    "/oauth/token",
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: back.searchParams.get("code")!,
        redirect_uri: REDIRECT,
        client_id,
        code_verifier: verifier,
        resource: `${ORIGIN}/mcp`,
      }),
    },
    ip,
  );
  expect(token.status).toBe(200);
  return ((await token.json()) as { access_token: string }).access_token;
}

type ToolCallResult = {
  tools: { name: string }[];
  content: { type: string; text: string }[];
  isError?: boolean;
};

let rpcId = 0;
async function mcp(token: string, method: string, params: unknown = {}) {
  const response = await fetchWorker("/mcp", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: (rpcId += 1), method, params }),
  });
  const raw = await response.text();
  // Pode vir como JSON ou como um evento SSE com o JSON em `data:`.
  const json = raw.trim().startsWith("{") ? raw : raw.split("\n").find((l) => l.startsWith("data:"))?.slice(5) ?? "{}";
  return { status: response.status, body: JSON.parse(json) as { result: ToolCallResult; error?: unknown } };
}

describe("Oráculo por MCP", () => {
  it("anuncia escopos de leitura e proposta nos metadados do recurso protegido e no desafio 401", async () => {
    const metadata = await fetchWorker("/.well-known/oauth-protected-resource/mcp");
    expect(metadata.status).toBe(200);
    const body = (await metadata.json()) as { scopes_supported?: string[] };
    expect(body.scopes_supported).toEqual(["estudo:ler", "estudo:propor"]);

    const unauthorized = await fetchWorker("/mcp", { method: "POST" });
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.headers.get("www-authenticate")).toContain('scope="estudo:ler estudo:propor"');
  });

  it("conecta por OAuth, lê o contexto e propõe sem alterar os dados", async () => {
    const student = await studentWithExam();
    const token = await connect(student.cookie);

    const tools = await mcp(token, "tools/list");
    expect(tools.status).toBe(200);
    expect(tools.body.result.tools.map((t: { name: string }) => t.name).sort()).toEqual([
      "contexto_de_estudo",
      "gerenciar_agenda",
      "listar_propostas",
      "propor_alteracoes",
      "propor_concurso",
      "propor_plano",
    ]);

    const context = await mcp(token, "tools/call", { name: "contexto_de_estudo", arguments: {} });
    const parsed = JSON.parse(context.body.result.content[0].text);
    expect(parsed.exam.name).toBe("TRT");
    expect(JSON.stringify(parsed)).not.toContain(student.userId);

    const proposal = await mcp(token, "tools/call", {
      name: "propor_alteracoes",
      arguments: { motivo: "Português pesa mais.", alteracoes: [{ op: "setSubjectWeight", subject: "Português", weight: 3 }] },
    });
    expect(proposal.body.result.isError).toBeFalsy();
    expect(proposal.body.result.content[0].text).toMatch(/caixa do Oráculo/);

    const inbox = await call("/api/proposals", { cookie: student.cookie });
    const { proposals } = (await inbox.json()) as { proposals: { author: string; source: string; reason: string }[] };
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({ author: "Claude", source: "mcp", reason: "Português pesa mais." });

    // A proposta não mexeu em nada: o peso continua o de antes.
    const pulled = await call("/api/sync/pull?since=0", { cookie: student.cookie });
    const rows = ((await pulled.json()) as { changes: { table: string; row: { weight?: number } }[] }).changes;
    expect(rows.filter((r) => r.table === "subjects").every((r) => r.row.weight === undefined)).toBe(true);
  });

  it("recusa proposta que cita matéria inexistente, com o motivo para a IA", async () => {
    const student = await studentWithExam();
    const token = await connect(student.cookie);
    const result = await mcp(token, "tools/call", {
      name: "propor_alteracoes",
      arguments: { motivo: "x", alteracoes: [{ op: "setSubjectWeight", subject: "Biologia", weight: 2 }] },
    });
    expect(result.body.result.isError).toBe(true);
    expect(result.body.result.content[0].text).toMatch(/Não encontramos a matéria/);
  });

  it("propõe matéria nova no concurso ativo sem criá-la", async () => {
    const student = await studentWithExam();
    const token = await connect(student.cookie);
    const result = await mcp(token, "tools/call", {
      name: "propor_alteracoes",
      arguments: {
        motivo: "O edital cobra Ética.",
        alteracoes: [{ op: "addSubject", subject: "Ética", topics: ["Código de ética"], cycleMinutes: 30 }],
      },
    });
    expect(result.body.result.isError).toBeFalsy();
    const repeated = await mcp(token, "tools/call", {
      name: "propor_alteracoes",
      arguments: { motivo: "x", alteracoes: [{ op: "addSubject", subject: "Português" }] },
    });
    expect(repeated.body.result.isError).toBe(true);
    expect(repeated.body.result.content[0].text).toMatch(/já existe/);

    const pulled = await call("/api/sync/pull?since=0", { cookie: student.cookie });
    const rows = ((await pulled.json()) as { changes: { table: string; row: { name?: string } }[] }).changes;
    expect(rows.some((r) => r.table === "subjects" && r.row.name === "Ética")).toBe(false);
  });

  it("propõe roteiros e assuntos novos via propor_alteracoes sem alterar o banco", async () => {
    const student = await studentWithExam();
    const token = await connect(student.cookie);
    const result = await mcp(token, "tools/call", {
      name: "propor_alteracoes",
      arguments: {
        motivo: "Organizar roteiro de Português.",
        alteracoes: [
          { op: "setSubjectNote", subject: "Português", note: "Apostila https://exemplo.com/pt" },
          { op: "addTopics", subject: "Português", topics: [{ name: "Concordância", note: "Cap. 5" }] },
          { op: "setTopicNote", subject: "Português", topic: "Crase", note: "Fazer 15 questões" },
        ],
      },
    });
    expect(result.body.result.isError).toBeFalsy();

    const inbox = (await (await call("/api/proposals", { cookie: student.cookie })).json()) as {
      proposals: { reason: string; payload: { kind: string; changes: { op: string }[] } }[];
    };
    expect(inbox.proposals).toHaveLength(1);
    expect(inbox.proposals[0].payload.changes.map((c) => c.op)).toEqual([
      "setSubjectNote",
      "addTopics",
      "setTopicNote",
    ]);
  });

  it("permite listar e atualizar proposta pendente própria sem duplicar, mas bloqueia de outro cliente/usuário ou já aplicada", async () => {
    const ana = await studentWithExam();
    const bia = await studentWithExam();
    const claudeAna = await connect(ana.cookie, "Claude");
    const otherClientAna = await connect(ana.cookie, "OutroAgente");
    const claudeBia = await connect(bia.cookie, "Claude");

    // Cria uma proposta colada manualmente pela Ana (não deve aparecer nem ser editável pelo MCP).
    const pastedRes = await call("/api/proposals", {
      cookie: ana.cookie,
      body: {
        reason: "Colada manualmente",
        payload: { kind: "changes", changes: [{ op: "setHoursPerWeek", hours: 12 }] },
      },
    });
    const { proposal: pasted } = (await pastedRes.json()) as { proposal: { id: string } };

    // Claude cria uma proposta e recebe o id.
    const created = await mcp(claudeAna, "tools/call", {
      name: "propor_alteracoes",
      arguments: {
        motivo: "Ajuste inicial",
        alteracoes: [{ op: "setSubjectWeight", subject: "Português", weight: 2 }],
      },
    });
    expect(created.body.result.isError).toBeFalsy();
    const idMatch = created.body.result.content[0].text.match(/id:\s*([0-9a-f-]+)/i);
    expect(idMatch).toBeTruthy();
    const proposalId = idMatch![1];

    // listar_propostas devolve só as propostas pendentes daquele cliente MCP.
    const listed = await mcp(claudeAna, "tools/call", { name: "listar_propostas", arguments: {} });
    const items = JSON.parse(listed.body.result.content[0].text) as { id: string; reason: string }[];
    expect(items.map((p) => p.id)).toEqual([proposalId]);
    expect(items[0].reason).toBe("Ajuste inicial");
    expect(listed.body.result.content[0].text).not.toContain(ana.userId);

    const listedOther = await mcp(otherClientAna, "tools/call", { name: "listar_propostas", arguments: {} });
    expect(listedOther.body.result.content[0].text).toMatch(/Nenhuma proposta pendente/);

    // Atualiza a própria proposta no lugar (sem duplicar).
    const updated = await mcp(claudeAna, "tools/call", {
      name: "propor_alteracoes",
      arguments: {
        propostaId: proposalId,
        motivo: "Ajuste refinado",
        alteracoes: [{ op: "setSubjectWeight", subject: "Português", weight: 4 }],
      },
    });
    expect(updated.body.result.isError).toBeFalsy();
    expect(updated.body.result.content[0].text).toContain(proposalId);

    const inboxAfterUpdate = (await (await call("/api/proposals", { cookie: ana.cookie })).json()) as {
      proposals: { id: string; reason: string; payload: { changes: { weight?: number }[] } }[];
    };
    const mcpProposals = inboxAfterUpdate.proposals.filter((p) => p.id === proposalId);
    expect(mcpProposals).toHaveLength(1);
    expect(mcpProposals[0].reason).toBe("Ajuste refinado");
    expect(mcpProposals[0].payload.changes[0].weight).toBe(4);
    expect(inboxAfterUpdate.proposals).toHaveLength(2); // 1 colada + 1 do Claude

    // Não pode atualizar proposta colada, nem de outro cliente, nem de outro usuário.
    const hijackPasted = await mcp(claudeAna, "tools/call", {
      name: "propor_alteracoes",
      arguments: {
        propostaId: pasted.id,
        motivo: "Tentativa",
        alteracoes: [{ op: "setHoursPerWeek", hours: 20 }],
      },
    });
    expect(hijackPasted.body.result.isError).toBe(true);

    const hijackOtherClient = await mcp(otherClientAna, "tools/call", {
      name: "propor_alteracoes",
      arguments: {
        propostaId: proposalId,
        motivo: "Outro cliente",
        alteracoes: [{ op: "setHoursPerWeek", hours: 20 }],
      },
    });
    expect(hijackOtherClient.body.result.isError).toBe(true);

    const hijackOtherUser = await mcp(claudeBia, "tools/call", {
      name: "propor_alteracoes",
      arguments: {
        propostaId: proposalId,
        motivo: "Outro usuário",
        alteracoes: [{ op: "setHoursPerWeek", hours: 20 }],
      },
    });
    expect(hijackOtherUser.body.result.isError).toBe(true);

    // Depois de aplicada, o próprio agente não pode mais alterar.
    await call(`/api/proposals/${proposalId}/status`, { cookie: ana.cookie, body: { status: "aplicada" } });
    const afterApplied = await mcp(claudeAna, "tools/call", {
      name: "propor_alteracoes",
      arguments: {
        propostaId: proposalId,
        motivo: "Tarde demais",
        alteracoes: [{ op: "setHoursPerWeek", hours: 25 }],
      },
    });
    expect(afterApplied.body.result.isError).toBe(true);
  });

  it("propõe campanha nova mesmo sem campanha ativa, só na caixa do próprio estudante", async () => {
    const ana = await verifiedUser();
    const bia = await studentWithExam();
    const token = await connect(ana.cookie);
    const context = await mcp(token, "tools/call", { name: "contexto_de_estudo", arguments: {} });
    expect(context.body.result.content[0].text).toMatch(/propor_plano/);

    const result = await mcp(token, "tools/call", {
      name: "propor_plano",
      arguments: {
        motivo: "Plano de TypeScript e Backend.",
        plano: { name: "Backend TS", kind: "general", hoursPerWeek: 12, subjects: [{ name: "TypeScript", weight: 3 }] },
      },
    });
    expect(result.body.result.isError).toBeFalsy();

    // Alias propor_concurso continua aceito por compatibilidade.
    const aliasResult = await mcp(token, "tools/call", {
      name: "propor_concurso",
      arguments: {
        motivo: "Edital do INSS saiu.",
        concurso: { name: "INSS", hoursPerWeek: 12, subjects: [{ name: "Direito Previdenciário", weight: 3 }] },
      },
    });
    expect(aliasResult.body.result.isError).toBeFalsy();

    const anaInbox = (await (await call("/api/proposals", { cookie: ana.cookie })).json()) as {
      proposals: { payload: { kind: string } }[];
    };
    expect(anaInbox.proposals.map((p) => p.payload.kind)).toEqual(["exam", "exam"]);
    const biaInbox = (await (await call("/api/proposals", { cookie: bia.cookie })).json()) as { proposals: unknown[] };
    expect(biaInbox.proposals).toEqual([]);

    // Nada foi criado: Ana continua sem campanha.
    const pulled = await call("/api/sync/pull?since=0", { cookie: ana.cookie });
    const rows = ((await pulled.json()) as { changes: { table: string }[] }).changes;
    expect(rows.some((r) => r.table === "exams")).toBe(false);
  });

  it("recusa campanha com o mesmo nome de uma que já existe", async () => {
    const student = await studentWithExam();
    const token = await connect(student.cookie);
    const result = await mcp(token, "tools/call", {
      name: "propor_plano",
      arguments: { motivo: "x", plano: { name: "trt", hoursPerWeek: 10, subjects: [{ name: "Português" }] } },
    });
    expect(result.body.result.isError).toBe(true);
    expect(result.body.result.content[0].text).toMatch(/Já existe uma campanha/);
  });

  it("sem token não entra, e revogar a conexão derruba o token", async () => {
    expect((await fetchWorker("/mcp", { method: "POST" })).status).toBe(401);
    const student = await studentWithExam();
    const token = await connect(student.cookie);
    const list = await call("/api/oraculo/conexoes", { cookie: student.cookie });
    const { connections } = (await list.json()) as { connections: { id: string; name: string }[] };
    expect(connections).toHaveLength(1);
    expect(connections[0].name).toBe("Claude");
    await call(`/api/oraculo/conexoes/${connections[0].id}`, { method: "DELETE", cookie: student.cookie });
    expect((await mcp(token, "tools/list")).status).toBe(401);
  });

  it("um estudante não vê nem revoga conexões de outro", async () => {
    const ana = await studentWithExam();
    const bia = await studentWithExam();
    await connect(ana.cookie);
    const biaList = await call("/api/oraculo/conexoes", { cookie: bia.cookie });
    expect(((await biaList.json()) as { connections: unknown[] }).connections).toEqual([]);
  });
});

describe("caixa de propostas", () => {
  it("recebe resposta colada, marca como aplicada e isola usuários", async () => {
    const ana = await studentWithExam();
    const bia = await studentWithExam();
    const created = await call("/api/proposals", {
      cookie: ana.cookie,
      body: {
        reason: "Revisão da semana",
        payload: { kind: "changes", changes: [{ op: "setHoursPerWeek", hours: 15 }] },
      },
    });
    expect(created.status).toBe(201);
    const { proposal } = (await created.json()) as { proposal: { id: string; source: string } };
    expect(proposal.source).toBe("colar");

    const foreign = await call(`/api/proposals/${proposal.id}/status`, { cookie: bia.cookie, body: { status: "aplicada" } });
    expect(foreign.status).toBe(404);
    expect(((await (await call("/api/proposals", { cookie: bia.cookie })).json()) as { proposals: unknown[] }).proposals).toEqual([]);

    const applied = await call(`/api/proposals/${proposal.id}/status`, { cookie: ana.cookie, body: { status: "aplicada" } });
    expect(applied.status).toBe(200);
    expect(((await (await call("/api/proposals", { cookie: ana.cookie })).json()) as { proposals: unknown[] }).proposals).toEqual([]);
  });

  it("recusa formato inválido e proposta grande demais", async () => {
    const student = await studentWithExam();
    const bad = await call("/api/proposals", { cookie: student.cookie, body: { reason: "x", payload: { kind: "apagar" } } });
    expect(bad.status).toBe(400);
    const huge = await call("/api/proposals", {
      cookie: student.cookie,
      body: {
        reason: "x",
        payload: {
          kind: "syllabus",
          syllabus: {
            exam: "TRT",
            role: "Técnico",
            subjects: Array.from({ length: 80 }, (_, i) => ({
              name: `Matéria ${i}`,
              topics: Array.from({ length: 10 }, (_, j) => ({ name: `Assunto ${j} `.repeat(20) })),
            })),
          },
        },
      },
    });
    expect(huge.status).toBe(422);
  });
});

describe("Oráculo sem aceite dos termos", () => {
  it("recusa as ferramentas até aceitar a versão vigente", async () => {
    const student = await studentWithExam();
    const token = await connect(student.cookie);
    await env.DB.prepare("delete from legal_acceptances where user_id = ?").bind(student.userId).run();
    const response = await fetchWorker("/mcp", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    expect(response.status).toBe(403);
  });

  it("permite revogar conexão mesmo sem aceite dos termos", async () => {
    const student = await studentWithExam();
    await connect(student.cookie);
    const list = await call("/api/oraculo/conexoes", { cookie: student.cookie });
    const { connections } = (await list.json()) as { connections: { id: string }[] };
    await env.DB.prepare("delete from legal_acceptances where user_id = ?").bind(student.userId).run();
    const revoked = await call(`/api/oraculo/conexoes/${connections[0].id}`, {
      method: "DELETE",
      cookie: student.cookie,
    });
    expect(revoked.status).toBe(200);
  });
});

describe("hardening OAuth e exclusão de conta", () => {
  it("escopo omitido pede todas as permissões do Oráculo (ler e propor)", async () => {
    const student = await studentWithExam();
    const registered = await fetchWorker("/oauth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ redirect_uris: [REDIRECT], client_name: "T3 Code", token_endpoint_auth_method: "none" }),
    });
    const { client_id } = (await registered.json()) as { client_id: string };
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    const query = new URLSearchParams({
      response_type: "code",
      client_id,
      redirect_uri: REDIRECT,
      code_challenge: challenge,
      code_challenge_method: "S256",
      resource: `${ORIGIN}/mcp`,
    });
    const authorize = await fetchWorker(`/authorize?${query}`, { headers: { cookie: student.cookie } });
    const handle = consentHandleFrom(authorize);
    const info = await fetchWorker("/oauth/consent/info", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: student.cookie, origin: ORIGIN },
      body: JSON.stringify({ handle }),
    });
    expect(info.status).toBe(200);
    expect(await info.json()).toMatchObject({ escopos: ["estudo:ler", "estudo:propor"] });

    // Outro usuário não pode ler os metadados de consentimento desse handle.
    const stranger = await verifiedUser();
    const crossTenant = await fetchWorker("/oauth/consent/info", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: stranger.cookie, origin: ORIGIN },
      body: JSON.stringify({ handle }),
    });
    expect(crossTenant.status).toBe(403);
  });

  it("escopo desconhecido recebe apenas leitura (estudo:ler)", async () => {
    const student = await studentWithExam();
    const registered = await fetchWorker("/oauth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ redirect_uris: [REDIRECT], client_name: "Leitor", token_endpoint_auth_method: "none" }),
    });
    const { client_id } = (await registered.json()) as { client_id: string };
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    const query = new URLSearchParams({
      response_type: "code",
      client_id,
      redirect_uri: REDIRECT,
      scope: "invalido:tudo",
      code_challenge: challenge,
      code_challenge_method: "S256",
      resource: `${ORIGIN}/mcp`,
    });
    const authorize = await fetchWorker(`/authorize?${query}`, { headers: { cookie: student.cookie } });
    expect(authorize.headers.get("x-content-type-options")).toBe("nosniff");
    expect(authorize.headers.get("x-frame-options")).toBe("DENY");
    const handle = consentHandleFrom(authorize);
    const info = await fetchWorker("/oauth/consent/info", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: student.cookie, origin: ORIGIN },
      body: JSON.stringify({ handle }),
    });
    expect(info.status).toBe(200);
    expect(await info.json()).toMatchObject({ escopos: ["estudo:ler"] });
  });

  it("excluir a conta revoga imediatamente os tokens MCP no OAuth", async () => {
    const student = await studentWithExam();
    const token = await connect(student.cookie);
    expect((await mcp(token, "tools/list")).status).toBe(200);

    const deleted = await fetchWorker("/api/auth/delete-user", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: student.cookie, origin: ORIGIN },
      body: JSON.stringify({ password: student.password }),
    });
    expect(deleted.status).toBe(200);
    expect((await mcp(token, "tools/list")).status).toBe(401);
  });

  it("gerenciar_agenda altera a agenda diretamente no sync e isola entre usuários", async () => {
    const student = await studentWithExam();
    const other = await studentWithExam();
    const token = await connect(student.cookie);
    const otherToken = await connect(other.cookie);

    const listed = await mcp(token, "tools/list");
    const listBody = listed.body as { result: { tools: { name: string }[] } };
    expect(listBody.result.tools.map((t) => t.name)).toContain("gerenciar_agenda");

    // Cria bloco direto pela tool MCP
    const created = await mcp(token, "tools/call", {
      name: "gerenciar_agenda",
      arguments: {
        acoes: [
          {
            op: "addScheduleBlock",
            date: "2026-12-16",
            start: "08:00",
            durationMinutes: 50,
            kind: "cycle",
            subject: "Português",
          },
          {
            op: "addScheduleBlock",
            date: "2026-12-16",
            start: "19:00",
            durationMinutes: 30,
            kind: "review",
            title: "Revisões",
          },
        ],
      },
    });
    expect(created.status).toBe(200);
    const createdBody = created.body as { result: { content: { text: string }[]; isError?: boolean } };
    expect(createdBody.result.isError).toBeFalsy();
    expect(createdBody.result.content[0].text).toContain("Agenda atualizada");

    // Aparece imediatamente no sync pull do estudante
    const pull = await fetchWorker("/api/sync/pull?since=0", { headers: { cookie: student.cookie } });
    const pullData = (await pull.json()) as { changes: { table: string; row: { id: string; date?: string } }[] };
    const blocks = pullData.changes.filter((c) => c.table === "scheduleBlocks");
    expect(blocks).toHaveLength(2);

    // Isolamento cross-tenant: outro usuário não consegue ver nem remover o bloco do primeiro
    const foreignRemove = await mcp(otherToken, "tools/call", {
      name: "gerenciar_agenda",
      arguments: {
        acoes: [{ op: "removeScheduleBlock", blockId: blocks[0].row.id }],
      },
    });
    const foreignBody = foreignRemove.body as { result: { isError?: boolean } };
    expect(foreignBody.result.isError).toBe(true);

    // Outro usuário não recebe blocos do primeiro no pull
    const otherPull = await fetchWorker("/api/sync/pull?since=0", { headers: { cookie: other.cookie } });
    const otherPullData = (await otherPull.json()) as { changes: { table: string }[] };
    expect(otherPullData.changes.filter((c) => c.table === "scheduleBlocks")).toHaveLength(0);
  });
});
