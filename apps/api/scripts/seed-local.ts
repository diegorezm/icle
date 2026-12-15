import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { hashPassword } from "better-auth/crypto";
import {
  addDays,
  addTopic,
  type AppData,
  cycleState,
  emptyData,
  ensureWeekTarget,
  playerProfile,
  recordMockExam,
  recordSession,
  setActiveExam,
  startExam,
  subjectsInOrder,
  today,
  topicsInOrder,
  uid,
  weekStartOf,
} from "@icle/domain";
import { currentVersion, LEGAL_DOCUMENT_NAMES } from "../src/legal/documents";

const DEMO_EMAIL = "demo@icle.local";
const DEMO_PASSWORD = "teste1234";
const DEMO_NAME = "Diego (Demo)";

function sqlVal(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number") return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function insert(table: string, cols: string[], values: unknown[]): string {
  return `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${values.map(sqlVal).join(", ")});`;
}

function buildDemoData(now: string): AppData {
  let data = emptyData();

  // 1) Backend TypeScript & Cloud (estudo livre, sem simulados)
  data = startExam(data, {
    name: "Backend TypeScript & Cloud",
    role: "Arquitetura e projetos",
    kind: "general",
    mockExamsEnabled: false,
    examDate: addDays(now, 90),
    hoursPerWeek: 12,
    subjects: [
      {
        name: "Rotinas Administrativas",
        weight: 4,
        questions: 20,
        pointsPerQuestion: 0.5,
        note: "30% da prova (20q). Priorize Redação Oficial, Gestão de Documentos, Estrutura Organizacional e Lei 14.133/2021. Documentação base: https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm",
        topics: [
          {
            name: "Atendimento ao público interno e externo",
            note: "[DIRETO QUESTÕES] Tema intuitivo (postura, empatia, escuta ativa, canais de atendimento). Faça baterias de questões de Assistente Administrativo e anote apenas conceitos que errar.",
          },
          {
            name: "Relacionamento interpessoal e comunicação organizacional",
            note: "[TEORIA CURTA + QUESTÕES] Comunicação organizacional cobra termos fixos (emissor, canal, ruído, feedback, barreiras, fluxos descendente/ascendente/lateral/diagonal).",
          },
          {
            name: "Redação oficial e administrativa",
            note: "[TEORIA CURTA + QUESTÕES] ALTA PRIORIDADE (cai na objetiva e na prática). Regras fechadas do Manual da Presidência: atributos, Padrão Ofício, fechos, pronomes de tratamento e espécies (ata, ofício, portaria, decreto).",
          },
          {
            name: "Elaboração, organização e encaminhamento de documentos e e-mails",
            note: "[DIRETO QUESTÕES] Aplicação prática de Redação Oficial e etiqueta de e-mail corporativo (assunto, CC/CCO, anexos, encaminhamento). Resolva direto questões da banca.",
          },
          {
            name: "Rotinas administrativas e organização do trabalho",
            note: "[DIRETO QUESTÕES] Bem genérico e intuitivo (agenda, prioridades, reuniões, rotina de escritório). Faça baterias curtas de questões.",
          },
          {
            name: "Estrutura organizacional, hierarquia, competências e fluxos",
            note: "[TEORIA CURTA + QUESTÕES] ALTA PRIORIDADE. Cobra classificações exatas: estrutura linear, funcional, linha-staff, matricial, departamentalização, organograma e amplitude de controle.",
          },
          {
            name: "Gestão de documentos: registro, arquivamento, tramitação e protocolo",
            note: "[TEORIA CURTA + QUESTÕES] ALTA PRIORIDADE. Arquivologia e Protocolo têm regras técnicas: 3 idades, tabela de temporalidade, métodos de arquivamento e regras de alfabetação.",
          },
          {
            name: "Cadastro, atualização, controle e conferência de informações",
            note: "[DIRETO QUESTÕES] Operacional e simples (validação, duplicidade, integridade, atualização cadastral e sigilo de dados).",
          },
          {
            name: "Planilhas, formulários, relatórios, cronogramas e controles",
            note: "[DIRETO QUESTÕES] Uso básico de planilhas, formulários, listagens e cronogramas no dia a dia administrativo.",
          },
          {
            name: "Noções de compras: DFD, ETP, termo de referência e requisições",
            note: "[TEORIA CURTA + QUESTÕES] ALTA PRIORIDADE. Termos técnicos da Lei 14.133/2021 (fase preparatória): diferença entre DFD, Estudo Técnico Preliminar (art. 18) e Termo de Referência (art. 6º).",
          },
          {
            name: "Suporte administrativo, material, patrimonial e logístico",
            note: "[TEORIA CURTA + QUESTÕES] Classificação ABC/XYZ, estoque mínimo, ponto de pedido, inventário, tombamento, almoxarifado e PEPS/UEPS.",
          },
          {
            name: "Controle e acompanhamento de processos, demandas e prazos",
            note: "[DIRETO QUESTÕES] Priorização, controle de prazos, pendências e fluxo de demandas. Resolva questões focadas em gargalos e SLAs internos.",
          },
        ],
      },
      {
        name: "TypeScript e Node",
        weight: 4,
        note: "Documentação oficial: https://www.typescriptlang.org/docs/handbook/intro.html — foco em tipos utilitários, narrowing, inferência condicional e arquitetura modular.",
        topics: [
          {
            name: "Tipos genéricos e inferência",
            note: "[TEORIA CURTA + PRÁTICA] Ler capítulo de Generics e fazer 3 exercícios de inferência condicional com infer e mapped types. Se já dominar o básico, vá direto para desafios práticos.",
          },
          "Event Loop e Streams",
          "Tratamento de erros",
          "ESM e monorepos",
        ],
      },
      {
        name: "Bancos de Dados e SQL",
        weight: 3,
        note: "Guia de SQLite e índices: https://www.sqlite.org/queryplanner.html",
        topics: ["Modelagem relacional", "Índices B-Tree e EXPLAIN", "Transações e ACID", "Migrações seguras"],
      },
      {
        name: "Arquitetura e Redes",
        weight: 3,
        topics: ["HTTP/2 e REST", "Autenticação OAuth e cookies", "Filas e Workers", "Cache e rate limiting"],
      },
      {
        name: "Testes e Qualidade",
        weight: 2,
        topics: ["Testes unitários puros", "Testes de integração", "Observabilidade e logs"],
      },
    ],
  });
  const devExamId = data.activeExamId!;
  const devSubjects = subjectsInOrder(data, devExamId);
  const tsFirstTopic = topicsInOrder(data, devSubjects[0].id)[0];
  data = addTopic(data, devSubjects[0].id, "Utility types (Pick, Omit, ReturnType)", tsFirstTopic.id);
  data = addTopic(data, devSubjects[0].id, "Discriminated unions", tsFirstTopic.id);

  const devNotes = [
    "Implementei exemplos de generics com inferência condicional.",
    "Revisei plano de execução com EXPLAIN QUERY PLAN no SQLite.",
    "Montei middleware de rate limiting com janela deslizante.",
    "Escrevi testes de integração cobrindo cenários de borda.",
    "Pratiquei refatoração de funções puras sem efeitos colaterais.",
    "Anotei boas práticas de índices compostos e cardinalidade.",
    "Estudei fluxo PKCE no OAuth 2.1 e rotação de refresh token.",
    "Revisão rápida dos conceitos de isolamento em transações.",
  ];

  const devSchedule: { daysAgo: number; type: "Teoria" | "Prática"; noteIdx: number }[] = [
    { daysAgo: 26, type: "Teoria", noteIdx: 0 },
    { daysAgo: 25, type: "Prática", noteIdx: 1 },
    { daysAgo: 24, type: "Teoria", noteIdx: 2 },
    { daysAgo: 23, type: "Prática", noteIdx: 3 },
    { daysAgo: 22, type: "Prática", noteIdx: 4 },
    { daysAgo: 19, type: "Teoria", noteIdx: 5 },
    { daysAgo: 18, type: "Prática", noteIdx: 6 },
    { daysAgo: 17, type: "Prática", noteIdx: 0 },
    { daysAgo: 16, type: "Teoria", noteIdx: 2 },
    { daysAgo: 15, type: "Prática", noteIdx: 7 },
    { daysAgo: 12, type: "Teoria", noteIdx: 1 },
    { daysAgo: 11, type: "Prática", noteIdx: 3 },
    { daysAgo: 10, type: "Prática", noteIdx: 4 },
    { daysAgo: 9, type: "Teoria", noteIdx: 6 },
    { daysAgo: 8, type: "Prática", noteIdx: 5 },
    { daysAgo: 3, type: "Teoria", noteIdx: 2 },
    { daysAgo: 2, type: "Prática", noteIdx: 4 },
    { daysAgo: 1, type: "Prática", noteIdx: 0 },
  ];

  for (let i = 0; i < devSchedule.length; i += 1) {
    const step = devSchedule[i];
    const date = addDays(now, -step.daysAgo);
    data = ensureWeekTarget(data, devExamId, weekStartOf(date), date);
    const block = cycleState(data, devExamId).next!;
    const topics = topicsInOrder(data, block.subjectId);
    const topic = topics[i % topics.length];
    data = recordSession(
      data,
      {
        examId: devExamId,
        subjectId: block.subjectId,
        topicId: topic.id,
        cycleItemId: block.id,
        type: step.type,
        minutes: block.minutes,
        note: devNotes[step.noteIdx],
      },
      date,
    );
  }

  for (const rev of data.reviews.filter((r) => r.examId === devExamId && r.dueDate < addDays(now, -3)).slice(0, 5)) {
    const topic = data.topics.find((t) => t.id === rev.topicId)!;
    data = recordSession(
      data,
      {
        examId: devExamId,
        subjectId: topic.subjectId,
        topicId: topic.id,
        type: "Revisão",
        minutes: 20,
        note: "Revisão espaçada concluída no prazo.",
      },
      rev.dueDate,
    );
  }

  // 2) ENEM 2027 (prova com questões e simulados ativos)
  data = startExam(data, {
    name: "ENEM 2027",
    role: "Preparação completa",
    board: "INEP",
    kind: "exam",
    mockExamsEnabled: true,
    examDate: addDays(now, 210),
    hoursPerWeek: 20,
    subjects: [
      { name: "Linguagens", questions: 45, topics: ["Interpretação de textos", "Literatura brasileira", "Gêneros textuais"] },
      { name: "Ciências Humanas", questions: 45, topics: ["História do Brasil", "Geografia urbana", "Filosofia moderna"] },
      { name: "Ciências da Natureza", questions: 45, topics: ["Mecânica clássica", "Química orgânica", "Genética e ecologia"] },
      { name: "Matemática", questions: 45, topics: ["Porcentagem e razão", "Funções afim e quadrática", "Geometria espacial", "Probabilidade"] },
      { name: "Redação", weight: 30, topics: ["Estrutura argumentativa", "Repertório sociocultural", "Proposta de intervenção"] },
    ],
  });
  const enemExamId = data.activeExamId!;
  const enemSubjects = subjectsInOrder(data, enemExamId);

  const enemSessions: { daysAgo: number; type: "Teoria" | "Prática" | "Questões"; q?: number; c?: number; note: string }[] = [
    { daysAgo: 20, type: "Teoria", note: "Resumo de competências da redação e tese." },
    { daysAgo: 19, type: "Questões", q: 20, c: 16, note: "Lista de interpretação de textos — bom ritmo." },
    { daysAgo: 18, type: "Questões", q: 20, c: 10, note: "Errei questões de cinemática e vetores; revisar fórmulas." },
    { daysAgo: 16, type: "Questões", q: 25, c: 14, note: "Funções quadráticas e gráficos — melhorar velocidade." },
    { daysAgo: 14, type: "Questões", q: 20, c: 17, note: "História do Brasil República com ótimo acerto." },
    { daysAgo: 11, type: "Prática", note: "Redação completa cronometrada em 55 min." },
    { daysAgo: 9, type: "Questões", q: 20, c: 13, note: "Química orgânica: funções oxigenadas." },
    { daysAgo: 6, type: "Questões", q: 20, c: 18, note: "Porcentagem e regra de três composta." },
    { daysAgo: 3, type: "Questões", q: 15, c: 9, note: "Leis de Newton — precisa de revisão extra." },
    { daysAgo: 1, type: "Prática", note: "Reescrita da introdução e proposta de intervenção." },
  ];

  for (let i = 0; i < enemSessions.length; i += 1) {
    const s = enemSessions[i];
    const date = addDays(now, -s.daysAgo);
    data = ensureWeekTarget(data, enemExamId, weekStartOf(date), date);
    const block = cycleState(data, enemExamId).next!;
    const topics = topicsInOrder(data, block.subjectId);
    const topic = topics[i % topics.length];
    data = recordSession(
      data,
      {
        examId: enemExamId,
        subjectId: block.subjectId,
        topicId: topic.id,
        cycleItemId: block.id,
        type: s.type,
        minutes: block.minutes,
        ...(s.q !== undefined ? { questions: s.q, correct: s.c } : {}),
        note: s.note,
      },
      date,
    );
  }

  const mockSpecs = [
    { daysAgo: 21, title: "Simulado Diagnóstico", lap: 0, scores: [28, 30, 21, 24] },
    { daysAgo: 11, title: "Simulado Volta 1", lap: 1, scores: [33, 34, 26, 29] },
    { daysAgo: 2, title: "Simulado Volta 2", lap: 2, scores: [37, 38, 31, 35] },
  ];
  for (const m of mockSpecs) {
    data = recordMockExam(data, {
      examId: enemExamId,
      date: addDays(now, -m.daysAgo),
      title: m.title,
      lap: m.lap,
      subjects: enemSubjects.slice(0, 4).map((subj, idx) => ({
        subjectId: subj.id,
        questions: 45,
        correct: m.scores[idx],
      })),
    });
  }

  // 3) Inglês (estudo livre leve)
  data = startExam(data, {
    name: "Inglês",
    role: "Fluência no dia a dia",
    kind: "general",
    mockExamsEnabled: false,
    hoursPerWeek: 6,
    subjects: [
      { name: "Escuta (Listening)", weight: 3, topics: ["Podcasts de tecnologia", "Shadowing de diálogos"] },
      { name: "Leitura (Reading)", weight: 2, topics: ["Artigos técnicos", "Livros em inglês"] },
      { name: "Fala (Speaking)", weight: 3, topics: ["Resumo em voz alta", "Conversação guiada"] },
      { name: "Vocabulário", weight: 2, topics: ["Phrasal verbs frequentes", "Expressões idiomáticas"] },
    ],
  });
  const engExamId = data.activeExamId!;
  for (let i = 0; i < 4; i += 1) {
    const date = addDays(now, -(5 - i));
    const block = cycleState(data, engExamId).next!;
    const topic = topicsInOrder(data, block.subjectId)[0];
    data = recordSession(
      data,
      {
        examId: engExamId,
        subjectId: block.subjectId,
        topicId: topic.id,
        cycleItemId: block.id,
        type: "Prática",
        minutes: block.minutes,
        note: "Sessão prática de imersão sem legendas.",
      },
      date,
    );
  }

  return setActiveExam(data, devExamId);
}

async function main() {
  const nowDate = today();
  const nowMs = Date.now();
  const userId = uid();
  const accountId = uid();
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const data = buildDemoData(nowDate);
  const profile = playerProfile(data, nowDate);

  let version = 0;
  const nextVer = () => (version += 1);
  const sql: string[] = [
    // Idempotente: apaga a conta demo anterior (ON DELETE CASCADE limpa todas as tabelas filhas).
    `DELETE FROM user WHERE email = ${sqlVal(DEMO_EMAIL)};`,
    insert(
      "user",
      ["id", "name", "email", "email_verified", "image", "created_at", "updated_at"],
      [userId, DEMO_NAME, DEMO_EMAIL, true, null, nowMs, nowMs],
    ),
    insert(
      "account",
      ["id", "account_id", "provider_id", "user_id", "password", "created_at", "updated_at"],
      [accountId, userId, "credential", userId, passwordHash, nowMs, nowMs],
    ),
  ];

  // Aceites legais vigentes para entrar direto no app sem bloqueio do LegalGate.
  for (const doc of LEGAL_DOCUMENT_NAMES) {
    sql.push(
      insert(
        "legal_acceptances",
        ["id", "user_id", "document", "version", "accepted_at", "ip_hash", "user_agent"],
        [uid(), userId, doc, currentVersion(doc).version, nowMs, null, "seed-local"],
      ),
    );
  }

  sql.push(
    insert(
      "user_settings",
      ["id", "user_id", "updated_at", "deleted_at", "version", "active_exam_id", "review_offsets", "skin", "seen_celebrations"],
      [userId, userId, nowMs, null, nextVer(), data.activeExamId, JSON.stringify(data.reviewOffsets), data.skin, JSON.stringify(data.seenCelebrations)],
    ),
  );

  for (const e of data.exams) {
    sql.push(
      insert(
        "exams",
        [
          "id", "user_id", "updated_at", "deleted_at", "version",
          "name", "role", "board", "exam_date", "kind", "mock_exams_enabled",
          "hours_per_week", "created_at", "cycle_position", "cycle_laps", "last_cycle_session_id",
        ],
        [
          e.id, userId, nowMs, null, nextVer(),
          e.name, e.role, e.board ?? null, e.examDate ?? null, e.kind ?? null,
          e.mockExamsEnabled === undefined ? null : e.mockExamsEnabled,
          e.hoursPerWeek, e.createdAt, e.cyclePosition, e.cycleLaps, e.lastCycleSessionId ?? null,
        ],
      ),
    );
  }

  for (const s of data.subjects) {
    sql.push(
      insert(
        "subjects",
        ["id", "user_id", "updated_at", "deleted_at", "version", "exam_id", "name", "note", "position", "weight", "questions", "points_per_question"],
        [s.id, userId, nowMs, null, nextVer(), s.examId, s.name, s.note ?? null, s.position, s.weight ?? null, s.questions ?? null, s.pointsPerQuestion ?? null],
      ),
    );
  }

  for (const t of data.topics) {
    sql.push(
      insert(
        "topics",
        ["id", "user_id", "updated_at", "deleted_at", "version", "subject_id", "parent_id", "name", "note", "position"],
        [t.id, userId, nowMs, null, nextVer(), t.subjectId, t.parentId ?? null, t.name, t.note ?? null, t.position],
      ),
    );
  }

  for (const c of data.cycle) {
    sql.push(
      insert(
        "cycle_items",
        ["id", "user_id", "updated_at", "deleted_at", "version", "exam_id", "subject_id", "minutes", "sort_order"],
        [c.id, userId, nowMs, null, nextVer(), c.examId, c.subjectId, c.minutes, c.order],
      ),
    );
  }

  for (const s of data.sessions) {
    sql.push(
      insert(
        "study_sessions",
        [
          "id", "user_id", "updated_at", "deleted_at", "version",
          "exam_id", "subject_id", "topic_id", "cycle_item_id",
          "type", "minutes", "date", "questions", "correct", "note",
        ],
        [
          s.id, userId, nowMs, null, nextVer(),
          s.examId, s.subjectId, s.topicId, s.cycleItemId ?? null,
          s.type, s.minutes, s.date, s.questions ?? null, s.correct ?? null, s.note ?? null,
        ],
      ),
    );
  }

  for (const r of data.reviews) {
    sql.push(
      insert(
        "reviews",
        [
          "id", "user_id", "updated_at", "deleted_at", "version",
          "exam_id", "topic_id", "session_id", "due_date", "stage",
          "completed_by_session_id", "shifted_by_session_id", "shift_days",
        ],
        [
          r.id, userId, nowMs, null, nextVer(),
          r.examId, r.topicId, r.sessionId, r.dueDate, r.stage,
          r.completedBySessionId ?? null, r.shiftedBySessionId ?? null, r.shiftDays ?? null,
        ],
      ),
    );
  }

  for (const w of data.weekTargets) {
    sql.push(
      insert(
        "week_targets",
        ["id", "user_id", "updated_at", "deleted_at", "version", "exam_id", "week_start", "total_minutes", "subjects"],
        [w.id, userId, nowMs, null, nextVer(), w.examId, w.weekStart, w.totalMinutes, JSON.stringify(w.subjects)],
      ),
    );
  }

  for (const m of data.mockExams) {
    sql.push(
      insert(
        "mock_exams",
        ["id", "user_id", "updated_at", "deleted_at", "version", "exam_id", "date", "title", "lap", "subjects"],
        [m.id, userId, nowMs, null, nextVer(), m.examId, m.date, m.title, m.lap, JSON.stringify(m.subjects)],
      ),
    );
  }

  sql.push(insert("sync_counters", ["user_id", "version"], [userId, version]));

  const dir = mkdtempSync(join(tmpdir(), "icle-seed-"));
  const sqlFile = join(dir, "seed.sql");
  try {
    writeFileSync(sqlFile, sql.join("\n") + "\n", "utf8");
    const result = spawnSync(
      "wrangler",
      ["d1", "execute", "DB", "--local", "--file", sqlFile],
      { stdio: "inherit" },
    );
    if (result.status !== 0) process.exit(result.status ?? 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  console.log("");
  console.log("Seed local concluído!");
  console.log(`  E-mail : ${DEMO_EMAIL}`);
  console.log(`  Senha  : ${DEMO_PASSWORD}`);
  console.log(`  Dados  : ${data.exams.length} campanhas · ${data.sessions.length} sessões · ${data.reviews.length} revisões · ${data.mockExams.length} simulados`);
  console.log(`  Perfil : ${profile.rank} · nível ${profile.level} · ${profile.xp} XP`);
}

await main();
