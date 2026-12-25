import { subjectsInOrder, topicPath } from "./topics";
import type { AppData } from "./types";

const FORMULA_CONTROL_PREFIX = /^[\t\r\n]/;
const FORMULA_TRIGGER_PREFIX = /^[=+\-@|%]/;

const cell = (value: unknown) => {
  const raw = value === undefined || value === null ? "" : String(value);
  // Evita que planilhas (Excel/Calc) executem fórmulas vindas de texto livre ou IA
  // (inclusive com espaços ou quebras de linha iniciais).
  const isFormula =
    typeof value === "string" &&
    (FORMULA_CONTROL_PREFIX.test(raw) || FORMULA_TRIGGER_PREFIX.test(raw.trimStart()));
  const text = isFormula ? `'${raw}` : raw;
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/**
 * Sessões em CSV (separador ";", como o Excel em português espera), uma por
 * linha, com concurso, matéria e assunto por nome.
 */
export function sessionsCsv(data: AppData): string {
  const exams = new Map(data.exams.map((e) => [e.id, e.name]));
  const subjects = new Map(data.subjects.map((s) => [s.id, s.name]));
  const topicById = new Map(data.topics.map((t) => [t.id, t]));
  const topics = new Map(data.topics.map((t) => [t.id, topicPath(data, t, topicById)]));
  const header = ["data", "concurso", "materia", "assunto", "tipo", "minutos", "questoes", "acertos", "anotacao"];
  const rows = [...data.sessions]
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .map((s) =>
      [s.date, exams.get(s.examId), subjects.get(s.subjectId), topics.get(s.topicId), s.type, s.minutes, s.questions, s.correct, s.note]
        .map(cell)
        .join(";"),
    );
  return [header.join(";"), ...rows].join("\r\n") + "\r\n";
}

function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  }
  return map;
}

/** Exportação completa em JSON, com nomes legíveis ao lado dos ids. */
export function exportJson(data: AppData) {
  const topicsBySubject = groupBy(data.topics, (t) => t.subjectId);
  const cycleByExam = groupBy(data.cycle, (c) => c.examId);
  const sessionsByExam = groupBy(data.sessions, (s) => s.examId);
  const reviewsByExam = groupBy(data.reviews, (r) => r.examId);
  const mocksByExam = groupBy(data.mockExams, (m) => m.examId);
  const targetsByExam = groupBy(data.weekTargets, (w) => w.examId);
  const scheduleByExam = groupBy(data.scheduleBlocks, (b) => b.examId);

  return {
    formato: "icle",
    versao: 1,
    concursos: data.exams.map((exam) => ({
      ...exam,
      materias: subjectsInOrder(data, exam.id).map((subject) => ({
        ...subject,
        assuntos: topicsBySubject.get(subject.id) ?? [],
      })),
      jornada: cycleByExam.get(exam.id) ?? [],
      sessoes: sessionsByExam.get(exam.id) ?? [],
      revisoes: reviewsByExam.get(exam.id) ?? [],
      simulados: mocksByExam.get(exam.id) ?? [],
      metasSemanais: targetsByExam.get(exam.id) ?? [],
      agenda: scheduleByExam.get(exam.id) ?? [],
    })),
    preferencias: {
      concursoAtivo: data.activeExamId,
      intervalosDeRevisao: data.reviewOffsets,
      skin: data.skin,
      comemoracoesVistas: data.seenCelebrations,
    },
  };
}
