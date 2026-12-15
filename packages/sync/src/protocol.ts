import { z } from "zod";
import { MAX_BATCH, TABLES } from "./meta";

export {
  MAX_BATCH,
  type Mutation,
  OfflineError,
  type PulledRow,
  type PullResponse,
  type PushRequest,
  type PushResponse,
  type Rejection,
  type SyncNotice,
  type Transport,
} from "./meta";

/** Envelope validado no servidor; a linha é validada depois, pela tabela. */
export const PushRequestSchema = z.strictObject({
  mutations: z
    .array(
      z.strictObject({
        id: z.string().min(1).max(64),
        table: z.enum(TABLES),
        op: z.enum(["upsert", "delete"]),
        rowId: z.string().min(1).max(64),
        row: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .max(MAX_BATCH),
});
