import { examUsesMockExams, type StudyKind } from "@icle/domain";
import { Button, Field, Icon, SelectField } from "@icle/ui";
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

const KIND_LABELS: Record<StudyKind, string> = {
  general: "Estudo livre",
  exam: "Prova ou concurso",
  course: "Faculdade ou curso",
  certification: "Certificação",
};

function formatDateBr(dateKey?: string): string | null {
  if (!dateKey) return null;
  const [y, m, d] = dateKey.split("-");
  return y && m && d ? `${d}/${m}/${y}` : dateKey;
}

/** Dados da campanha: resumo enxuto por padrão e edição sob demanda. */
export function ExamForm({ exam, syllabus }: { exam: Exam; syllabus: Syllabus }) {
  const [open, setOpen] = useState(false);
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
  const formattedDate = formatDateBr(exam.examDate);

  const summaryParts = [
    KIND_LABELS[exam.kind ?? "exam"],
    exam.role.trim() || null,
    exam.board?.trim() || null,
    `${exam.hoursPerWeek} h/semana`,
    formattedDate ? `Alvo ${formattedDate}` : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-muted">{summaryParts.join(" · ")}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="quiet" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            <span className="flex items-center gap-1.5">
              <Icon name="pencil" className="size-4" />
              {open ? "Fechar ajustes" : "Editar campanha"}
            </span>
          </Button>
          <Button variant="quiet" onClick={syllabus.newExam}>
            Nova campanha
          </Button>
        </div>
      </div>

      {open && (
        <div className="flex flex-col gap-3 border-t-[1.5px] border-dashed border-rule pt-3">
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
            <Button
              variant="quiet"
              className="text-rose-strong"
              onClick={() => syllabus.askDelete("exam", exam.id, exam.name)}
            >
              Excluir campanha
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
