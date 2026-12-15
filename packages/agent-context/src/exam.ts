import { z } from "zod";
import { type AppData, isDateKey, startExam, STUDY_KINDS } from "@icle/domain";
import type { ChangePreview } from "./changes";
import { nameSchema, positiveSchema, sameName } from "./parse";

/**
 * Uma campanha de estudo nova (concurso, curso, faculdade, certificação, idioma
 * ou estudo livre): matérias, assuntos e meta semanal. Ao aplicar, vira a
 * campanha ativa e ganha uma jornada montada pelos pesos.
 */
export const NewExamSchema = z.strictObject({
  name: nameSchema,
  role: nameSchema.optional(),
  board: nameSchema.optional(),
  examDate: z.string().refine(isDateKey, "Use a data no formato AAAA-MM-DD.").optional(),
  kind: z.enum(STUDY_KINDS).optional(),
  mockExamsEnabled: z.boolean().optional(),
  hoursPerWeek: z.number().positive().max(112),
  subjects: z
    .array(
      z.strictObject({
        name: nameSchema,
        questions: z.number().int().positive().max(1000).optional(),
        pointsPerQuestion: positiveSchema.optional(),
        weight: positiveSchema.optional(),
        note: z.string().trim().max(1000).optional(),
        topics: z
          .array(
            z.union([
              nameSchema,
              z.strictObject({ name: nameSchema, note: z.string().trim().max(1000).optional() }),
            ]),
          )
          .max(200)
          .optional(),
      }),
    )
    .min(1)
    .max(60),
});
export type NewExam = z.infer<typeof NewExamSchema>;

/** Prévia da campanha nova. Lança erro se já existe uma campanha com o mesmo nome. */
export function previewNewExam(data: AppData, exam: NewExam): ChangePreview[] {
  if (data.exams.some((item) => sameName(item.name, exam.name)))
    throw new Error(`Já existe uma campanha chamada '${exam.name}'.`);
  const details = [exam.role, exam.board, exam.examDate].filter(Boolean).join(" · ");
  return [
    {
      title: `Nova campanha: ${exam.name}`,
      before: "não existe",
      after: `${exam.subjects.length} matérias · ${exam.hoursPerWeek}h por semana${details ? ` · ${details}` : ""} · vira a campanha ativa`,
    },
    ...exam.subjects.map((subject) => ({
      title: `Nova matéria: ${subject.name}`,
      before: "não existe",
      after: `${subject.topics?.length ?? 0} assuntos${subject.questions ? ` · ${subject.questions} questões` : subject.weight ? ` · peso ${subject.weight}` : ""}`,
    })),
  ];
}

export function applyNewExam(data: AppData, exam: NewExam): AppData {
  previewNewExam(data, exam);
  return startExam(data, exam);
}
