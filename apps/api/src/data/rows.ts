import { type Row, SETTINGS_ID, type TableName } from "@icle/sync";

/** Campos de controle de sincronização que vivem no D1 e não entram na linha do protocolo. */
export const SYNC_META_COLUMNS = new Set(["userId", "updatedAt", "deletedAt", "version"]);

/** Converte uma linha crua do D1 para o formato limpo do protocolo (sem metadados nem nulos). */
export function toProtocolRow(table: TableName, row: Record<string, unknown>): Row & { id: string } {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (!SYNC_META_COLUMNS.has(key) && value !== null) clean[key] = value;
  }
  if (table === "userSettings") {
    clean.id = SETTINGS_ID;
    if (!("activeExamId" in clean)) clean.activeExamId = null;
  }
  return clean as Row & { id: string };
}
