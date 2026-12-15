import { type AppData, emptyData, SKINS } from "@icle/domain";
import { rowSchemas, SETTINGS_ID } from "./tables";

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, value]) => value !== undefined && value !== null));
}

/**
 * Valida e reconstrói `AppData` a partir do arquivo JSON exportado pelo Icle
 * (`formato: "icle"`, `versao: 1`). Cada linha passa pelo schema do protocolo
 * de sync; qualquer formato inválido lança erro legível antes de tocar nos dados.
 */
export function parseBackupJson(raw: unknown): AppData {
  if (!isRecord(raw) || raw.formato !== "icle" || raw.versao !== 1 || !Array.isArray(raw.concursos)) {
    throw new Error("Arquivo inválido. Escolha um backup JSON exportado pelo Icle.");
  }

  const data = emptyData();

  for (const entry of raw.concursos) {
    if (!isRecord(entry)) throw new Error("Campanha inválida no backup.");
    const {
      materias,
      jornada,
      sessoes,
      revisoes,
      simulados,
      metasSemanais,
      ...examRaw
    } = entry;

    const exam = rowSchemas.exams.safeParse(stripUndefined(examRaw));
    if (!exam.success) throw new Error("Dados de campanha inválidos no backup.");
    data.exams.push(exam.data);

    for (const subEntry of asArray(materias)) {
      if (!isRecord(subEntry)) throw new Error("Matéria inválida no backup.");
      const { assuntos, ...subjectRaw } = subEntry;
      const subject = rowSchemas.subjects.safeParse(stripUndefined(subjectRaw));
      if (!subject.success) throw new Error("Dados de matéria inválidos no backup.");
      data.subjects.push(subject.data);

      for (const topicEntry of asArray(assuntos)) {
        if (!isRecord(topicEntry)) throw new Error("Assunto inválido no backup.");
        const topic = rowSchemas.topics.safeParse(stripUndefined(topicEntry));
        if (!topic.success) throw new Error("Dados de assunto inválidos no backup.");
        data.topics.push(topic.data);
      }
    }

    for (const cycleEntry of asArray(jornada)) {
      if (!isRecord(cycleEntry)) throw new Error("Bloco da jornada inválido no backup.");
      const item = rowSchemas.cycleItems.safeParse(stripUndefined(cycleEntry));
      if (!item.success) throw new Error("Dados da jornada inválidos no backup.");
      data.cycle.push(item.data);
    }

    for (const sessionEntry of asArray(sessoes)) {
      if (!isRecord(sessionEntry)) throw new Error("Sessão inválida no backup.");
      const session = rowSchemas.studySessions.safeParse(stripUndefined(sessionEntry));
      if (!session.success) throw new Error("Dados de sessão inválidos no backup.");
      data.sessions.push(session.data);
    }

    for (const reviewEntry of asArray(revisoes)) {
      if (!isRecord(reviewEntry)) throw new Error("Revisão inválida no backup.");
      const review = rowSchemas.reviews.safeParse(stripUndefined(reviewEntry));
      if (!review.success) throw new Error("Dados de revisão inválidos no backup.");
      data.reviews.push(review.data);
    }

    for (const mockEntry of asArray(simulados)) {
      if (!isRecord(mockEntry)) throw new Error("Simulado inválido no backup.");
      const mock = rowSchemas.mockExams.safeParse(stripUndefined(mockEntry));
      if (!mock.success) throw new Error("Dados de simulado inválidos no backup.");
      data.mockExams.push(mock.data);
    }

    for (const targetEntry of asArray(metasSemanais)) {
      if (!isRecord(targetEntry)) throw new Error("Meta semanal inválida no backup.");
      const target = rowSchemas.weekTargets.safeParse(stripUndefined(targetEntry));
      if (!target.success) throw new Error("Dados de meta semanal inválidos no backup.");
      data.weekTargets.push(target.data);
    }
  }

  if (isRecord(raw.preferencias)) {
    const prefs = raw.preferencias;
    const validSkins = new Set<string>(SKINS.map((s) => s.id));
    const parsedSettings = rowSchemas.userSettings.safeParse({
      id: SETTINGS_ID,
      activeExamId: typeof prefs.concursoAtivo === "string" ? prefs.concursoAtivo : null,
      reviewOffsets: Array.isArray(prefs.intervalosDeRevisao) ? prefs.intervalosDeRevisao : data.reviewOffsets,
      skin: typeof prefs.skin === "string" && validSkins.has(prefs.skin) ? prefs.skin : data.skin,
      seenCelebrations: Array.isArray(prefs.comemoracoesVistas) ? prefs.comemoracoesVistas : [],
    });
    if (parsedSettings.success) {
      data.activeExamId = parsedSettings.data.activeExamId;
      data.reviewOffsets = parsedSettings.data.reviewOffsets;
      data.skin = parsedSettings.data.skin as AppData["skin"];
      data.seenCelebrations = parsedSettings.data.seenCelebrations;
    }
  }

  if (data.activeExamId && !data.exams.some((e) => e.id === data.activeExamId)) {
    data.activeExamId = data.exams[0]?.id ?? null;
  } else if (!data.activeExamId && data.exams.length > 0) {
    data.activeExamId = data.exams[0].id;
  }

  return data;
}
