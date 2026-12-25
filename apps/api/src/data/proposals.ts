import { and, count, desc, eq, gt, isNull } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import {
  MAX_PROPOSAL_BYTES,
  previewProposal,
  type Proposal,
  type ProposalInput,
  proposalExpiry,
  proposalSize,
} from "@icle/agent-context";
import { type Db, proposals, type StudyTableName, studyTables } from "@icle/db";
import { type AppData, uid } from "@icle/domain";
import { assemble, type Row, type TableName } from "@icle/sync";
import { toProtocolRow } from "./rows";

/**
 * Dados ativos de estudo do usuário montados diretamente em um único `db.batch()`,
 * filtrando `deleted_at IS NULL` (sem ler tombstones nem paginar).
 */
export async function loadAppData(
  db: Db,
  userId: string,
  tables?: readonly StudyTableName[],
): Promise<AppData> {
  const names = (tables ?? (Object.keys(studyTables) as StudyTableName[])) as readonly StudyTableName[];
  const queries: BatchItem<"sqlite">[] = names.map((name) => {
    const table = studyTables[name];
    return db
      .select()
      .from(table)
      .where(and(eq(table.userId, userId), isNull(table.deletedAt)));
  });
  const results = (await db.batch(
    queries as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]],
  )) as unknown as Record<string, unknown>[][];
  const byTable = new Map<TableName, (Row & { id: string })[]>();
  for (let i = 0; i < names.length; i += 1) {
    byTable.set(
      names[i],
      (results[i] ?? []).map((row) => toProtocolRow(names[i], row)),
    );
  }
  return assemble((table) => byTable.get(table) ?? []);
}

export class ProposalError extends Error {}

/** Caixa de propostas do usuário da sessão (ou da conexão MCP). */
export function proposalsData(db: Db, userId: string) {
  const normalizeAuthor = (author: string) => author.slice(0, 80) || "IA";

  const PROPOSAL_TABLES = ["exams", "subjects", "topics", "cycleItems", "scheduleBlocks", "userSettings"] as const;

  const validateForUser = async (input: ProposalInput, examIdOverride?: string) => {
    if (proposalSize(input) > MAX_PROPOSAL_BYTES)
      throw new ProposalError("A proposta é grande demais. Divida em partes menores.");
    const data = await loadAppData(db, userId, PROPOSAL_TABLES);
    const examId = examIdOverride ?? data.activeExamId ?? "";
    // Uma campanha nova não depende da ativa; o resto precisa de uma campanha ativa.
    if (input.payload.kind !== "exam" && !data.exams.some((e) => e.id === examId))
      throw new ProposalError("O estudante ainda não tem uma campanha de estudo ativa.");
    try {
      previewProposal(data, examId, input.payload);
    } catch (error) {
      throw new ProposalError(error instanceof Error ? error.message : "Proposta inválida.");
    }
    return { examId };
  };

  return {
    async pending(now = Date.now()): Promise<Proposal[]> {
      const rows = await db
        .select()
        .from(proposals)
        .where(and(eq(proposals.userId, userId), eq(proposals.status, "pendente"), gt(proposals.expiresAt, now)))
        .orderBy(desc(proposals.createdAt))
        .limit(50);
      return rows.map(({ userId: _user, ...row }) => row as Proposal);
    },

    async pendingByAuthor(source: Proposal["source"], author: string, now = Date.now()): Promise<Proposal[]> {
      const rows = await db
        .select()
        .from(proposals)
        .where(
          and(
            eq(proposals.userId, userId),
            eq(proposals.source, source),
            eq(proposals.author, normalizeAuthor(author)),
            eq(proposals.status, "pendente"),
            gt(proposals.expiresAt, now),
          ),
        )
        .orderBy(desc(proposals.createdAt))
        .limit(20);
      return rows.map(({ userId: _user, ...row }) => row as Proposal);
    },

    /**
     * Guarda uma proposta depois de validar o formato (já feito pelo Zod),
     * o tamanho e se tudo o que ela cita existe nos dados atuais.
     */
    async create(
      input: ProposalInput,
      meta: { source: Proposal["source"]; author: string; examId?: string },
      now = Date.now(),
    ): Promise<Proposal> {
      const [{ total }] = await db
        .select({ total: count() })
        .from(proposals)
        .where(and(eq(proposals.userId, userId), eq(proposals.status, "pendente"), gt(proposals.expiresAt, now)));
      if (total >= 50)
        throw new ProposalError("A caixa de propostas está cheia (limite de 50). Aplique ou descarte algumas antes.");
      const { examId } = await validateForUser(input, meta.examId);
      const proposal: Proposal = {
        id: uid(),
        source: meta.source,
        author: normalizeAuthor(meta.author),
        examId,
        reason: input.reason,
        payload: input.payload,
        status: "pendente",
        createdAt: now,
        expiresAt: proposalExpiry(now),
      };
      await db.insert(proposals).values({ ...proposal, userId });
      return proposal;
    },

    /**
     * Atualiza uma proposta ainda pendente do mesmo autor/origem em vez de criar outra.
     * Revalida tamanho e referências nos dados atuais e renova a validade de 7 dias.
     */
    async update(
      id: string,
      input: ProposalInput,
      meta: { source: Proposal["source"]; author: string; examId?: string },
      now = Date.now(),
    ): Promise<Proposal> {
      const { examId } = await validateForUser(input, meta.examId);
      const author = normalizeAuthor(meta.author);
      const [updated] = await db
        .update(proposals)
        .set({
          examId,
          reason: input.reason,
          payload: input.payload,
          createdAt: now,
          expiresAt: proposalExpiry(now),
        })
        .where(
          and(
            eq(proposals.id, id),
            eq(proposals.userId, userId),
            eq(proposals.source, meta.source),
            eq(proposals.author, author),
            eq(proposals.status, "pendente"),
            gt(proposals.expiresAt, now),
          ),
        )
        .returning();
      if (!updated)
        throw new ProposalError(
          "Proposta pendente não encontrada para este cliente (pode já ter sido aplicada, descartada ou expirada). Envie sem propostaId para criar uma nova.",
        );
      const { userId: _user, ...proposal } = updated;
      return proposal as Proposal;
    },

    async setStatus(id: string, status: "aplicada" | "descartada", now = Date.now()) {
      const result = await db
        .update(proposals)
        .set({ status })
        .where(
          and(
            eq(proposals.id, id),
            eq(proposals.userId, userId),
            eq(proposals.status, "pendente"),
            gt(proposals.expiresAt, now),
          ),
        )
        .returning({ id: proposals.id });
      return result.length > 0;
    },
  };
}
