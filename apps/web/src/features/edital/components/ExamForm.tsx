import { examUsesMockExams, type StudyKind } from "@icle/domain";
import { Button, Field, SelectField } from "@icle/ui";
import { useState } from "react";
import type { Syllabus } from "../hooks/useSyllabus";

type Exam = NonNullable<Syllabus["view"]>["exam"];
type Draft = Partial<{ name: string; role: string; board: string; examDate: string; hoursPerWeek: string }>;

const KIND_OPTIONS: { value: StudyKind; label: string }[] = [
  { value: "general", label: "Estudo livre" },
  { value: "exam", label: "Prova ou concurso" },
  { value: "course", label: "Faculdade ou curso" },
  { value: "certification", label: "Certificação" },
];

/** Dados da campanha. Salva ao sair de cada campo e acompanha atualizações externas. */
export function ExamForm({ exam, syllabus }: { exam: Exam; syllabus: Syllabus }) {
  const [draft, setDraft] = useState<Draft>({});
  const values = {
    name: draft.name ?? exam.name,
    role: draft.role ?? exam.role,
    board: draft.board ?? exam.board ?? "",
    examDate: draft.examDate ?? exam.examDate ?? "",
    hoursPerWeek: draft.hoursPerWeek ?? String(exam.hoursPerWeek),
  };
  const set = (field: keyof Draft) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [field]: e.target.value }));
  const save = () => {
    const hours = Number(values.hoursPerWeek);
    syllabus.saveExam({
      name: values.name.trim() || exam.name,
      role: values.role.trim(),
      board: values.board.trim() || undefined,
      examDate: values.examDate || undefined,
      ...(hours >= 1 && hours <= 112 ? { hoursPerWeek: hours } : {}),
    });
    setDraft({});
  };
  const mockExamsOn = examUsesMockExams(exam);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Campanha" value={values.name} onChange={set("name")} onBlur={save} />
        <Field label="Objetivo ou foco" value={values.role} onChange={set("role")} onBlur={save} />
        <Field label="Instituição ou banca" value={values.board} onChange={set("board")} onBlur={save} />
        <Field label="Data alvo" type="date" value={values.examDate} onChange={set("examDate")} onBlur={save} />
        <Field
          label="Horas por semana"
          type="number"
          min={1}
          max={112}
          value={values.hoursPerWeek}
          onChange={set("hoursPerWeek")}
          onBlur={save}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-end gap-4">
          <SelectField
            label="Tipo de estudo"
            value={exam.kind ?? "exam"}
            options={KIND_OPTIONS}
            onChange={(e) => syllabus.saveExam({ kind: e.target.value as StudyKind })}
            className="w-48"
          />
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={mockExamsOn}
              onChange={(e) => syllabus.saveExam({ mockExamsEnabled: e.target.checked })}
              className="size-4 accent-teal-strong"
            />
            Mostrar simulados (Chefe da volta)
          </label>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="quiet" onClick={syllabus.newExam}>
            Nova campanha
          </Button>
          <Button variant="quiet" className="text-rose-strong" onClick={() => syllabus.askDelete("exam", exam.id, exam.name)}>
            Excluir campanha
          </Button>
        </div>
      </div>
    </div>
  );
}
