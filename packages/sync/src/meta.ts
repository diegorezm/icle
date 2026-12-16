import type {
  AppData,
  CycleItem,
  Exam,
  MockExam,
  Review,
  ScheduleBlock,
  StudySession,
  Subject,
  Topic,
  WeekTarget,
} from "@icle/domain";

/**
 * Tabelas sincronizadas, na ordem pais antes dos filhos. Inserções seguem
 * esta ordem; exclusões seguem a ordem inversa.
 */
export const TABLES = [
  "userSettings",
  "exams",
  "subjects",
  "topics",
  "cycleItems",
  "studySessions",
  "reviews",
  "weekTargets",
  "mockExams",
  "scheduleBlocks",
] as const;
export type TableName = (typeof TABLES)[number];

/** Id fixo da linha de preferências no protocolo; o servidor usa o id do usuário. */
export const SETTINGS_ID = "me";

export type UserSettingsRow = {
  id: typeof SETTINGS_ID;
  activeExamId: string | null;
  reviewOffsets: number[];
  skin: string;
  seenCelebrations: string[];
};

export type RowByTable = {
  userSettings: UserSettingsRow;
  exams: Exam;
  subjects: Subject;
  topics: Topic;
  cycleItems: CycleItem;
  studySessions: StudySession;
  reviews: Review;
  weekTargets: WeekTarget;
  mockExams: MockExam;
  scheduleBlocks: ScheduleBlock;
};

export type Row<T extends TableName = TableName> = RowByTable[T];

/** Coleção do `AppData` que guarda cada tabela (as preferências ficam soltas). */
export const collectionOf = {
  exams: "exams",
  subjects: "subjects",
  topics: "topics",
  cycleItems: "cycle",
  studySessions: "sessions",
  reviews: "reviews",
  weekTargets: "weekTargets",
  mockExams: "mockExams",
  scheduleBlocks: "scheduleBlocks",
} as const satisfies Record<Exclude<TableName, "userSettings">, keyof AppData>;

export const settingsRow = (data: AppData): Row<"userSettings"> => ({
  id: SETTINGS_ID,
  activeExamId: data.activeExamId,
  reviewOffsets: data.reviewOffsets,
  skin: data.skin,
  seenCelebrations: data.seenCelebrations,
});

/**
 * Uma alteração em uma linha. `id` identifica a mutação (idempotência):
 * reenviar a mesma mutação não aplica nada duas vezes.
 */
export type Mutation =
  | { id: string; table: TableName; op: "upsert"; rowId: string; row: Row }
  | { id: string; table: TableName; op: "delete"; rowId: string };

export const MAX_BATCH = 200;

export type PushRequest = { mutations: Mutation[] };

export type Rejection = { id: string; reason: string };

export type PushResponse = {
  /** Mutações aplicadas agora ou já aplicadas antes. */
  accepted: string[];
  /** Mutações recusadas, com o motivo para mostrar ao estudante. */
  rejected: Rejection[];
  /** Última versão do usuário depois do push. */
  version: number;
};

export type PulledRow = {
  table: TableName;
  row: Row;
  deleted: boolean;
  version: number;
};

export type PullResponse = {
  changes: PulledRow[];
  /** Cursor para o próximo pull. */
  version: number;
  /** Há mais mudanças além desta página. */
  hasMore: boolean;
};

/** Aviso enviado pelo WebSocket quando outro aparelho grava algo ou chega conclusão do timer. */
export type SyncNotice = { type: "version"; version: number } | { type: "timer" };

/** Rede. Deve lançar `OfflineError` quando não há conexão. */
export type Transport = {
  push(request: PushRequest): Promise<PushResponse>;
  pull(since: number): Promise<PullResponse>;
};

export class OfflineError extends Error {
  constructor(cause?: unknown) {
    super("Sem conexão.", { cause });
    this.name = "OfflineError";
  }
}
