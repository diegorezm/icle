import { z } from "zod";
import {
  addCycleItem,
  addTopic as addDomainTopic,
  type AppData,
  type CycleItem,
  GENERAL_TOPIC,
  getCycleItems,
  nextPosition,
  replaceCycle,
  type Subject,
  subjectWeight,
  type Topic,
  topicPath,
  uid,
  updateExam,
  updateSubject,
  updateTopicNote,
} from "@icle/domain";
import { nameSchema, positiveSchema, sameName } from "./parse";

const minutesSchema = z.number().int().min(10).max(240);
const noteSchema = z.string().trim().max(1000);
const topicInputSchema = z.union([
  nameSchema,
  z.strictObject({
    name: nameSchema,
    note: noteSchema.optional(),
  }),
]);

/**
 * Alterações que um agente pode propor. Elas nunca são aplicadas direto:
 * o app mostra a prévia de cada uma e só aplica após a confirmação do usuário.
 * Matérias e assuntos são referenciados pelo nome exato do contexto. As
 * alterações valem em ordem: um `setCycle`, `addTopics` ou `setTopicNote` pode
 * citar a matéria ou assunto criado antes na mesma proposta.
 */
export const ChangeSchema = z.discriminatedUnion("op", [
  z.strictObject({
    op: z.literal("setSubjectWeight"),
    subject: nameSchema,
    weight: positiveSchema,
    reason: z.string().max(500).optional(),
  }),
  z.strictObject({
    op: z.literal("setHoursPerWeek"),
    hours: z.number().positive().max(112),
    reason: z.string().max(500).optional(),
  }),
  z.strictObject({
    op: z.literal("setCycle"),
    blocks: z
      .array(
        z.strictObject({
          subject: nameSchema,
          minutes: minutesSchema,
        }),
      )
      .min(1)
      .max(80),
    reason: z.string().max(500).optional(),
  }),
  z.strictObject({
    op: z.literal("addSubject"),
    subject: nameSchema,
    questions: z.number().int().positive().max(1000).optional(),
    pointsPerQuestion: positiveSchema.optional(),
    weight: positiveSchema.optional(),
    /** Roteiro ou material principal da matéria (opcional). */
    note: noteSchema.optional(),
    /** Assuntos em ordem (string ou `{ name, note }`). Sem eles ganha um assunto genérico. */
    topics: z.array(topicInputSchema).max(200).optional(),
    /** Minutos de um bloco novo no fim da jornada. Sem isso a matéria fica fora do ciclo. */
    cycleMinutes: minutesSchema.optional(),
    reason: z.string().max(500).optional(),
  }),
  z.strictObject({
    op: z.literal("setSubjectNote"),
    subject: nameSchema,
    note: noteSchema,
    reason: z.string().max(500).optional(),
  }),
  z.strictObject({
    op: z.literal("addTopics"),
    subject: nameSchema,
    topics: z.array(topicInputSchema).min(1).max(100),
    reason: z.string().max(500).optional(),
  }),
  z.strictObject({
    op: z.literal("setTopicNote"),
    subject: nameSchema,
    topic: nameSchema,
    note: noteSchema,
    reason: z.string().max(500).optional(),
  }),
]);
export type Change = z.infer<typeof ChangeSchema>;

export type ChangePreview = { title: string; before: string; after: string; reason?: string };

function normalizeTopicEntry(entry: z.infer<typeof topicInputSchema>): { name: string; note?: string } {
  return typeof entry === "string"
    ? { name: entry }
    : { name: entry.name, ...(entry.note ? { note: entry.note } : {}) };
}

function findSubject(data: AppData, examId: string, name: string) {
  const subject = data.subjects.find(
    (item) => item.examId === examId && sameName(item.name, name),
  );
  if (!subject)
    throw new Error(
      `Não encontramos a matéria '${name}'. Verifique a resposta antes de aplicar.`,
    );
  return subject;
}

function findTopic(data: AppData, subjectId: string, subjectName: string, name: string) {
  const subjectTopics = data.topics.filter((t) => t.subjectId === subjectId);
  const byId = new Map(subjectTopics.map((t) => [t.id, t]));
  const topic = subjectTopics.find(
    (item) => sameName(item.name, name) || sameName(topicPath(data, item, byId), name),
  );
  if (!topic)
    throw new Error(
      `Não encontramos o assunto '${name}' em '${subjectName}'. Verifique a resposta antes de aplicar.`,
    );
  return topic;
}

const formatHours = (minutes: number) =>
  `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;

const shorten = (text: string, max = 90) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

type AddSubject = Extract<Change, { op: "addSubject" }>;
type AddTopics = Extract<Change, { op: "addTopics" }>;

function addSubject(data: AppData, examId: string, change: AddSubject): AppData {
  const siblings = data.subjects.filter((item) => item.examId === examId);
  if (siblings.some((item) => sameName(item.name, change.subject)))
    throw new Error(`A matéria '${change.subject}' já existe nesta campanha.`);
  const subject: Subject = {
    id: uid(),
    examId,
    name: change.subject,
    position: nextPosition(siblings),
    ...(change.questions
      ? { questions: change.questions, pointsPerQuestion: change.pointsPerQuestion ?? 1 }
      : change.weight
        ? { weight: change.weight }
        : {}),
    ...(change.note ? { note: change.note } : {}),
  };
  const entries: { name: string; note?: string }[] = [];
  for (const raw of change.topics ?? []) {
    const entry = normalizeTopicEntry(raw);
    if (!entries.some((seen) => sameName(seen.name, entry.name))) entries.push(entry);
  }
  const topics: Topic[] = (entries.length ? entries : [{ name: GENERAL_TOPIC }]).map(
    (entry, position) => ({
      id: uid(),
      subjectId: subject.id,
      name: entry.name,
      position,
      ...(entry.note ? { note: entry.note } : {}),
    }),
  );
  const next = { ...data, subjects: [...data.subjects, subject], topics: [...data.topics, ...topics] };
  return change.cycleMinutes ? addCycleItem(next, examId, subject.id, change.cycleMinutes) : next;
}

function addTopicsToSubject(data: AppData, examId: string, change: AddTopics): AppData {
  const subject = findSubject(data, examId, change.subject);
  let next = data;
  const existing = next.topics.filter((t) => t.subjectId === subject.id);
  const seen = new Set(existing.map((t) => t.name.trim().toLocaleLowerCase("pt-BR")));
  for (const raw of change.topics) {
    const entry = normalizeTopicEntry(raw);
    const key = entry.name.trim().toLocaleLowerCase("pt-BR");
    if (seen.has(key)) continue;
    seen.add(key);
    next = addDomainTopic(next, subject.id, entry.name, undefined, entry.note);
  }
  return next;
}

function previewOne(data: AppData, examId: string, change: Change): ChangePreview {
  switch (change.op) {
    case "setSubjectWeight": {
      const subject = findSubject(data, examId, change.subject);
      return {
        title: `Peso de ${subject.name}`,
        before: String(subjectWeight(subject)),
        after: String(change.weight),
        reason: change.reason,
      };
    }
    case "setHoursPerWeek": {
      const exam = data.exams.find((item) => item.id === examId);
      return {
        title: "Meta semanal",
        before: `${exam?.hoursPerWeek ?? 0}h`,
        after: `${change.hours}h`,
        reason: change.reason,
      };
    }
    case "setCycle": {
      change.blocks.forEach((block) => findSubject(data, examId, block.subject));
      const current = getCycleItems(data, examId);
      const total = change.blocks.reduce((sum, block) => sum + block.minutes, 0);
      return {
        title: "Ciclo de estudos",
        before: `${current.length} blocos · ${formatHours(current.reduce((sum, item) => sum + item.minutes, 0))}`,
        after: `${change.blocks.length} blocos · ${formatHours(total)}`,
        reason: change.reason,
      };
    }
    case "addSubject": {
      const uniqueTopics: { name: string; note?: string }[] = [];
      for (const raw of change.topics ?? []) {
        const entry = normalizeTopicEntry(raw);
        if (!uniqueTopics.some((seen) => sameName(seen.name, entry.name))) uniqueTopics.push(entry);
      }
      const topics = uniqueTopics.length;
      const weight = change.questions
        ? `${change.questions} questões`
        : `peso ${change.weight ?? 1}`;
      return {
        title: `Nova matéria: ${change.subject}`,
        before: "não existe",
        after: [
          topics ? `${topics} assuntos` : "sem assuntos ainda",
          weight,
          change.cycleMinutes ? `entra na jornada com ${change.cycleMinutes} min` : "fora da jornada",
        ].join(" · "),
        reason: change.reason,
      };
    }
    case "setSubjectNote": {
      const subject = findSubject(data, examId, change.subject);
      return {
        title: `Roteiro de ${subject.name}`,
        before: subject.note ? shorten(subject.note) : "vazio",
        after: change.note ? shorten(change.note) : "removido",
        reason: change.reason,
      };
    }
    case "addTopics": {
      const subject = findSubject(data, examId, change.subject);
      const existing = data.topics.filter((t) => t.subjectId === subject.id);
      const seen = new Set(existing.map((t) => t.name.trim().toLocaleLowerCase("pt-BR")));
      let added = 0;
      for (const raw of change.topics) {
        const key = normalizeTopicEntry(raw).name.trim().toLocaleLowerCase("pt-BR");
        if (!seen.has(key)) {
          seen.add(key);
          added += 1;
        }
      }
      return {
        title: `Assuntos em ${subject.name}`,
        before: `${existing.length} assuntos`,
        after: added ? `+${added} ${added === 1 ? "novo assunto" : "novos assuntos"}` : "nenhum assunto novo",
        reason: change.reason,
      };
    }
    case "setTopicNote": {
      const subject = findSubject(data, examId, change.subject);
      const topic = findTopic(data, subject.id, subject.name, change.topic);
      return {
        title: `Roteiro: ${subject.name} · ${topic.name}`,
        before: topic.note ? shorten(topic.note) : "vazio",
        after: change.note ? shorten(change.note) : "removido",
        reason: change.reason,
      };
    }
  }
}

function applyOne(data: AppData, examId: string, change: Change): AppData {
  switch (change.op) {
    case "setSubjectWeight": {
      const subject = findSubject(data, examId, change.subject);
      return updateSubject(data, subject.id, { weight: change.weight });
    }
    case "setHoursPerWeek":
      return updateExam(data, examId, { hoursPerWeek: change.hours });
    case "setCycle": {
      const items: CycleItem[] = change.blocks.map((block, order) => ({
        id: uid(),
        examId,
        subjectId: findSubject(data, examId, block.subject).id,
        minutes: block.minutes,
        order,
      }));
      return replaceCycle(data, examId, items);
    }
    case "addSubject":
      return addSubject(data, examId, change);
    case "setSubjectNote": {
      const subject = findSubject(data, examId, change.subject);
      return updateSubject(data, subject.id, { note: change.note });
    }
    case "addTopics":
      return addTopicsToSubject(data, examId, change);
    case "setTopicNote": {
      const subject = findSubject(data, examId, change.subject);
      const topic = findTopic(data, subject.id, subject.name, change.topic);
      return updateTopicNote(data, topic.id, change.note);
    }
  }
}

/**
 * Descreve cada alteração como antes/depois, na ordem em que seriam
 * aplicadas. Lança erro se alguma referência não existir.
 */
export function previewChanges(
  data: AppData,
  examId: string,
  changes: Change[],
): ChangePreview[] {
  if (!data.exams.some((item) => item.id === examId)) throw new Error("Campanha não encontrada.");
  const previews: ChangePreview[] = [];
  changes.reduce<AppData>((current, change) => {
    previews.push(previewOne(current, examId, change));
    return applyOne(current, examId, change);
  }, data);
  return previews;
}

export function applyChanges(
  data: AppData,
  examId: string,
  changes: Change[],
): AppData {
  if (!data.exams.some((item) => item.id === examId)) throw new Error("Campanha não encontrada.");
  return changes.reduce<AppData>((current, change) => applyOne(current, examId, change), data);
}
