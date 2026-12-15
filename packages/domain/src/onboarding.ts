import { buildCycle } from "./cycle";
import { today } from "./dates";
import { uid } from "./ids";
import type { AppData, StudyKind, Subject, Topic } from "./types";

export type StarterTopic = string | { name: string; note?: string };

export type StarterSubject = {
  name: string;
  /** Questões e pontos por questão, quando a prova informa (viram o peso). */
  questions?: number;
  pointsPerQuestion?: number;
  /** Peso direto (prioridade), quando não há contagem de questões. */
  weight?: number;
  /** Roteiro ou material principal da matéria (opcional). */
  note?: string;
  /** Assuntos iniciais, em ordem. Sem eles a matéria ganha um assunto genérico. */
  topics?: StarterTopic[];
};

export type StartExamInput = {
  name: string;
  role?: string;
  board?: string;
  /** Data alvo ou da prova em AAAA-MM-DD, quando já é conhecida. */
  examDate?: string;
  kind?: StudyKind;
  mockExamsEnabled?: boolean;
  hoursPerWeek: number;
  subjects: StarterSubject[];
};

export const GENERAL_TOPIC = "Conteúdo geral";

/**
 * Cria uma campanha de estudo com matérias, assuntos e um ciclo pronto, deixando-a
 * ativa. Toda matéria recebe ao menos um assunto para que a primeira sessão já
 * possa ser registrada. Nomes de matéria repetidos ou vazios são ignorados.
 */
export function startExam(data: AppData, input: StartExamInput): AppData {
  const examId = uid();
  const seen = new Set<string>();
  const subjects: Subject[] = [];
  const topics: Topic[] = [];
  for (const starter of input.subjects) {
    const name = starter.name.trim();
    const key = name.toLocaleLowerCase("pt-BR");
    if (!name || seen.has(key)) continue;
    seen.add(key);
    const subject: Subject = {
      id: uid(),
      examId,
      name,
      position: subjects.length,
      ...(starter.questions
        ? { questions: starter.questions, pointsPerQuestion: starter.pointsPerQuestion ?? 1 }
        : starter.weight
          ? { weight: starter.weight }
          : {}),
      ...(starter.note?.trim() ? { note: starter.note.trim().slice(0, 1000) } : {}),
    };
    subjects.push(subject);
    const items = (starter.topics || [])
      .map((t) =>
        typeof t === "string"
          ? { name: t.trim(), note: undefined }
          : { name: t.name.trim(), note: t.note?.trim() ? t.note.trim().slice(0, 1000) : undefined },
      )
      .filter((t) => t.name);
    (items.length ? items : [{ name: GENERAL_TOPIC, note: undefined }]).forEach((topic, position) =>
      topics.push({
        id: uid(),
        subjectId: subject.id,
        name: topic.name,
        position,
        ...(topic.note ? { note: topic.note } : {}),
      }),
    );
  }
  const next: AppData = {
    ...data,
    exams: [
      ...data.exams,
      {
        id: examId,
        name: input.name.trim(),
        role: input.role?.trim() || "",
        ...(input.board?.trim() ? { board: input.board.trim() } : {}),
        ...(input.examDate ? { examDate: input.examDate } : {}),
        ...(input.kind ? { kind: input.kind } : {}),
        ...(input.mockExamsEnabled !== undefined ? { mockExamsEnabled: input.mockExamsEnabled } : {}),
        hoursPerWeek: input.hoursPerWeek,
        createdAt: today(),
        cyclePosition: 0,
        cycleLaps: 0,
      },
    ],
    subjects: [...data.subjects, ...subjects],
    topics: [...data.topics, ...topics],
    activeExamId: examId,
  };
  return { ...next, cycle: [...next.cycle, ...buildCycle(next, examId)] };
}

/** Campanha de exemplo, para conhecer o app antes de montar o próprio plano. */
export const EXAMPLE_EXAM: StartExamInput = {
  name: "Campanha de exemplo",
  role: "Rotina geral",
  kind: "general",
  hoursPerWeek: 12,
  subjects: [
    { name: "Português", weight: 2, topics: ["Interpretação de textos", "Coesão", "Concordância", "Pontuação"] },
    { name: "Inglês", weight: 2, topics: ["Leitura técnica", "Escuta ativa", "Vocabulário"] },
    { name: "Programação", weight: 3, topics: ["Estruturas de dados", "APIs REST", "Testes automatizados"] },
    { name: "Matemática e Lógica", weight: 2, topics: ["Porcentagem", "Probabilidade", "Estatística básica"] },
  ],
};
