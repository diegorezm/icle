/** Cliente do sync (TanStack DB), sem Zod. Fica fora do índice para não entrar no Worker. */
export * from "./client";
export * from "./storage";
export {
  OfflineError,
  type PullResponse,
  type PushResponse,
  type SyncNotice,
  type Transport,
} from "./meta";
