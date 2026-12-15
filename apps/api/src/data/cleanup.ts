import { and, eq, isNotNull, lt, or } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import {
  type Db,
  proposals,
  session,
  type StudyTableName,
  studyTables,
  syncMutations,
  timerCompletions,
  timerTokens,
  verification,
} from "@icle/db";

const MUTATION_RETENTION_MS = 30 * 86_400_000;
const PROPOSAL_ARCHIVE_MS = 30 * 86_400_000;
const TIMER_RETENTION_MS = 30 * 86_400_000;
const TOMBSTONE_RETENTION_MS = 180 * 86_400_000;

/**
 * Limpeza diária de registros expirados (executada no cron do Worker):
 * sessões e verificações vencidas, histórico antigo de idempotência do sync,
 * propostas e conclusões de timer expiradas, tokens revogados antigos e
 * tombstones com mais de 180 dias.
 */
export async function runHousekeeping(db: Db, now = Date.now()): Promise<void> {
  const cutoffDate = new Date(now);
  const tombstoneCutoff = now - TOMBSTONE_RETENTION_MS;
  const tombstoneDeletes: BatchItem<"sqlite">[] = (Object.keys(studyTables) as StudyTableName[])
    .filter((name) => name !== "userSettings")
    .map((name) => {
      const table = studyTables[name];
      return db.delete(table).where(and(isNotNull(table.deletedAt), lt(table.deletedAt, tombstoneCutoff)));
    });
  await db.batch([
    db.delete(session).where(lt(session.expiresAt, cutoffDate)),
    db.delete(verification).where(lt(verification.expiresAt, cutoffDate)),
    db.delete(syncMutations).where(lt(syncMutations.appliedAt, now - MUTATION_RETENTION_MS)),
    db
      .delete(proposals)
      .where(
        or(
          and(eq(proposals.status, "pendente"), lt(proposals.expiresAt, now)),
          lt(proposals.expiresAt, now - PROPOSAL_ARCHIVE_MS),
        ),
      ),
    db
      .delete(timerCompletions)
      .where(
        or(
          and(eq(timerCompletions.status, "pendente"), lt(timerCompletions.expiresAt, now)),
          lt(timerCompletions.expiresAt, now - TIMER_RETENTION_MS),
        ),
      ),
    db
      .delete(timerTokens)
      .where(and(isNotNull(timerTokens.revokedAt), lt(timerTokens.revokedAt, now - TIMER_RETENTION_MS))),
    ...tombstoneDeletes,
  ] as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
}
