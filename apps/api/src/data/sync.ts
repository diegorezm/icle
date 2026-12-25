import { and, asc, count, eq, getTableColumns, gt, inArray, isNull, ne, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { type Db, type StudyTableName, studyTables, syncCounters, syncMutations } from "@icle/db";
import {
  type PulledRow,
  type PullResponse,
  type PushResponse,
  type Rejection,
  rowSchemas,
  type TableName,
} from "@icle/sync";
import { SYNC_META_COLUMNS, toProtocolRow } from "./rows";

const PULL_LIMIT = 500;
/** O Cloudflare D1 limita a 100 parâmetros por consulta; mantemos folga para `userId`. */
const MAX_SQL_IN = 80;
/** Limites generosos de registros ativos por conta para proteger o D1 compartilhado. */
const TABLE_QUOTAS: Partial<Record<TableName, number>> = {
  exams: 50,
  subjects: 500,
  topics: 5_000,
  cycleItems: 500,
  studySessions: 25_000,
  reviews: 25_000,
  mockExams: 1_000,
  weekTargets: 1_000,
  scheduleBlocks: 10_000,
};

function chunks<T>(items: T[], size = MAX_SQL_IN): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

const isUniqueConstraint = (error: unknown) => {
  const text = String(error instanceof Error ? `${error.message} ${error.cause ?? ""}` : error);
  return /UNIQUE constraint failed/i.test(text);
};

type Incoming = { id: string; table: TableName; op: "upsert" | "delete"; rowId: string; row?: unknown };

/**
 * Escrita e leitura do sync, sempre presas ao `userId` da sessão.
 *
 * Push: cada mutação válida incrementa o contador do usuário e grava a linha
 * com essa versão, tudo em um único lote do D1 (atômico). Vence a última
 * escrita que chega. Mutações repetidas são ignoradas; inválidas ou que tocam
 * linha de outro usuário voltam recusadas com o motivo.
 */
export function syncData(db: Db, userId: string) {
  /** Id da linha no banco: as preferências usam o id do usuário. */
  const dbId = (table: TableName, rowId: string) =>
    table === "userSettings" ? userId : rowId;

  const nextVersion = sql`(select ${syncCounters.version} from ${syncCounters} where ${syncCounters.userId} = ${userId})`;

  async function alreadyApplied(ids: string[]) {
    const unique = [...new Set(ids)];
    if (!unique.length) return new Set<string>();
    const queries = chunks(unique).map((slice) =>
      db
        .select({ id: syncMutations.mutationId })
        .from(syncMutations)
        .where(and(eq(syncMutations.userId, userId), inArray(syncMutations.mutationId, slice))),
    );
    const pages = await db.batch(queries as [typeof queries[0], ...typeof queries]);
    return new Set(pages.flat().map((row) => row.id));
  }

  /** Ids que já existem e pertencem a outro usuário, por tabela. */
  async function foreignIds(mutations: Incoming[]) {
    const taken = new Set<string>();
    const byTable = new Map<TableName, Set<string>>();
    for (const m of mutations) {
      if (m.table === "userSettings") continue;
      const set = byTable.get(m.table) ?? new Set<string>();
      set.add(m.rowId);
      byTable.set(m.table, set);
    }
    const entries: { name: TableName; query: BatchItem<"sqlite"> }[] = [];
    for (const [name, ids] of byTable) {
      const table = studyTables[name];
      for (const slice of chunks([...ids])) {
        entries.push({
          name,
          query: db
            .select({ id: table.id })
            .from(table)
            .where(and(inArray(table.id, slice), ne(table.userId, userId))),
        });
      }
    }
    if (!entries.length) return taken;
    const queries = entries.map((e) => e.query) as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]];
    const results = (await db.batch(queries)) as unknown as { id: string }[][];
    for (let i = 0; i < entries.length; i += 1) {
      for (const row of results[i] ?? []) taken.add(`${entries[i].name}:${row.id}`);
    }
    return taken;
  }

  /** Contagem de linhas ativas e ids já ativos do usuário nas tabelas afetadas pelo lote. */
  async function loadQuotas(mutations: Incoming[]) {
    const touchedIds = new Map<TableName, Set<string>>();
    const tablesWithUpsert = new Set<TableName>();
    for (const m of mutations) {
      if (TABLE_QUOTAS[m.table] === undefined) continue;
      if (m.op === "upsert") tablesWithUpsert.add(m.table);
      const set = touchedIds.get(m.table) ?? new Set<string>();
      set.add(m.rowId);
      touchedIds.set(m.table, set);
    }
    const activeCount = new Map<TableName, number>();
    const activeIds = new Map<TableName, Set<string>>();
    if (!tablesWithUpsert.size) return { activeCount, activeIds };
    const entries: { kind: "count" | "ids"; name: TableName; query: BatchItem<"sqlite"> }[] = [];
    for (const name of tablesWithUpsert) {
      const ids = touchedIds.get(name)!;
      const table = studyTables[name];
      activeIds.set(name, new Set());
      entries.push({
        kind: "count",
        name,
        query: db
          .select({ total: count() })
          .from(table)
          .where(and(eq(table.userId, userId), isNull(table.deletedAt))),
      });
      for (const slice of chunks([...ids])) {
        entries.push({
          kind: "ids",
          name,
          query: db
            .select({ id: table.id })
            .from(table)
            .where(and(eq(table.userId, userId), isNull(table.deletedAt), inArray(table.id, slice))),
        });
      }
    }
    const results = (await db.batch(
      entries.map((e) => e.query) as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]],
    )) as unknown as Record<string, unknown>[][];
    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i];
      if (entry.kind === "count") {
        activeCount.set(entry.name, Number(results[i]?.[0]?.total ?? 0));
      } else {
        const set = activeIds.get(entry.name)!;
        for (const row of results[i] ?? []) set.add(String(row.id));
      }
    }
    return { activeCount, activeIds };
  }

  function upsertStatement(name: TableName, row: Record<string, unknown>, now: number) {
    const table = studyTables[name];
    const values: Record<string, unknown> = {};
    for (const key of Object.keys(getTableColumns(table)))
      if (!SYNC_META_COLUMNS.has(key)) values[key] = row[key] ?? null;
    values.id = dbId(name, String(row.id));
    const { id: _id, ...changes } = values;
    return db
      .insert(table)
      .values({ ...values, userId, updatedAt: now, deletedAt: null, version: nextVersion } as never)
      .onConflictDoUpdate({
        target: table.id,
        set: { ...changes, updatedAt: now, deletedAt: null, version: nextVersion } as never,
        setWhere: eq(table.userId, userId),
      });
  }

  function deleteStatement(name: TableName, rowId: string, now: number) {
    const table = studyTables[name];
    return db
      .update(table)
      .set({ deletedAt: now, updatedAt: now, version: nextVersion } as never)
      .where(and(eq(table.id, dbId(name, rowId)), eq(table.userId, userId)));
  }

  async function currentVersion() {
    const [row] = await db
      .select({ version: syncCounters.version })
      .from(syncCounters)
      .where(eq(syncCounters.userId, userId));
    return row?.version ?? 0;
  }

  async function pushAttempt(mutations: Incoming[], allowRetry: boolean): Promise<PushResponse> {
    const now = Date.now();
    const applied = await alreadyApplied(mutations.map((m) => m.id));
    const fresh = mutations.filter((m) => !applied.has(m.id));
    const [taken, { activeCount, activeIds }] = await Promise.all([
      foreignIds(fresh),
      loadQuotas(fresh),
    ]);
    // Contabiliza deletes pendentes neste lote para que substituições (upsert + delete)
    // no limite da quota não recusem os registros novos enquanto apagam os antigos.
    const pendingDeletes = new Map<TableName, Set<string>>();
    for (const m of fresh) {
      if (m.op !== "delete" || m.table === "userSettings") continue;
      if (taken.has(`${m.table}:${m.rowId}`)) continue;
      if (activeIds.get(m.table)?.has(m.rowId)) {
        const set = pendingDeletes.get(m.table) ?? new Set<string>();
        set.add(m.rowId);
        pendingDeletes.set(m.table, set);
      }
    }
    const accepted: string[] = [];
    const rejected: Rejection[] = [];
    const statements: BatchItem<"sqlite">[] = [];
    const acceptedMutationRows: { userId: string; mutationId: string; appliedAt: number }[] = [];
    const seen = new Set<string>();

    for (const m of mutations) {
      if (applied.has(m.id) || seen.has(m.id)) {
        accepted.push(m.id);
        continue;
      }
      seen.add(m.id);
      if (taken.has(`${m.table}:${m.rowId}`)) {
        rejected.push({ id: m.id, reason: "Esse registro pertence a outra conta." });
        continue;
      }
      let write: BatchItem<"sqlite">;
      if (m.op === "upsert") {
        const parsed = rowSchemas[m.table].safeParse(m.row);
        if (!parsed.success) {
          const issue = parsed.error.issues[0];
          rejected.push({
            id: m.id,
            reason: `Dado inválido em ${m.table}${issue?.path.length ? `.${issue.path.join(".")}` : ""}.`,
          });
          continue;
        }
        if (parsed.data.id !== m.rowId) {
          rejected.push({ id: m.id, reason: "O id da linha não confere com a mutação." });
          continue;
        }
        const quota = TABLE_QUOTAS[m.table];
        if (quota !== undefined) {
          const existing = activeIds.get(m.table);
          const plannedDeletes = pendingDeletes.get(m.table)?.size ?? 0;
          const current = activeCount.get(m.table) ?? 0;
          if (!existing?.has(m.rowId)) {
            if (current - plannedDeletes >= quota) {
              rejected.push({ id: m.id, reason: "Limite de registros atingido nesta conta." });
              continue;
            }
            activeCount.set(m.table, current + 1);
            existing?.add(m.rowId);
          }
        }
        write = upsertStatement(m.table, parsed.data as Record<string, unknown>, now);
      } else {
        if (m.table === "userSettings") {
          rejected.push({ id: m.id, reason: "As preferências da conta não podem ser apagadas." });
          continue;
        }
        pendingDeletes.get(m.table)?.delete(m.rowId);
        const existing = activeIds.get(m.table);
        if (existing?.delete(m.rowId)) {
          activeCount.set(m.table, Math.max(0, (activeCount.get(m.table) ?? 1) - 1));
        }
        write = deleteStatement(m.table, m.rowId, now);
      }
      statements.push(
        db
          .update(syncCounters)
          .set({ version: sql`${syncCounters.version} + 1` })
          .where(eq(syncCounters.userId, userId)),
        write,
      );
      acceptedMutationRows.push({ userId, mutationId: m.id, appliedAt: now });
      accepted.push(m.id);
    }

    if (statements.length) {
      // Insere sync_mutations em blocos de até 30 linhas (3 parâmetros/linha <= 100 do D1).
      // Sem onConflictDoNothing: retry concorrente aborta o lote inteiro atomicamente.
      for (const slice of chunks(acceptedMutationRows, 30)) {
        statements.push(db.insert(syncMutations).values(slice));
      }
      try {
        const results = await db.batch([
          db.insert(syncCounters).values({ userId, version: 0 }).onConflictDoNothing(),
          ...statements,
          db.select({ version: syncCounters.version }).from(syncCounters).where(eq(syncCounters.userId, userId)),
        ] as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
        const last = results.at(-1) as unknown as { version: number }[] | undefined;
        return { accepted, rejected, version: last?.[0]?.version ?? (await currentVersion()) };
      } catch (error) {
        if (allowRetry && isUniqueConstraint(error)) return pushAttempt(mutations, false);
        throw error;
      }
    }
    return { accepted, rejected, version: await currentVersion() };
  }

  return {
    push(mutations: Incoming[]): Promise<PushResponse> {
      return pushAttempt(mutations, true);
    },

    async pull(since: number, limit = PULL_LIMIT): Promise<PullResponse> {
      const names = Object.keys(studyTables) as StudyTableName[];
      // Um único batch garante snapshot consistente entre todas as tabelas e a versão atual.
      const queries: BatchItem<"sqlite">[] = [
        ...names.map((name) => {
          const table = studyTables[name];
          return db
            .select()
            .from(table)
            .where(and(eq(table.userId, userId), gt(table.version, since)))
            .orderBy(asc(table.version))
            .limit(limit + 1);
        }),
        db.select({ version: syncCounters.version }).from(syncCounters).where(eq(syncCounters.userId, userId)),
      ];
      const results = (await db.batch(
        queries as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]],
      )) as unknown as Record<string, unknown>[][];
      const changes: PulledRow[] = [];
      for (let i = 0; i < names.length; i += 1) {
        for (const row of results[i] ?? []) changes.push(toPulled(names[i], row));
      }
      const counterRows = results[names.length] as unknown as { version: number }[] | undefined;
      const versionNow = counterRows?.[0]?.version ?? 0;
      changes.sort((a, b) => a.version - b.version);
      const page = changes.slice(0, limit);
      const hasMore = changes.length > limit;
      return {
        changes: page,
        hasMore,
        version: hasMore ? page[page.length - 1].version : Math.max(since, versionNow),
      };
    },
  };
}

/** Linha do banco no formato do protocolo: sem campos de controle e sem nulos. */
function toPulled(table: TableName, row: Record<string, unknown>): PulledRow {
  return {
    table,
    row: toProtocolRow(table, row),
    deleted: row.deletedAt !== null,
    version: row.version as number,
  };
}

export type SyncData = ReturnType<typeof syncData>;
