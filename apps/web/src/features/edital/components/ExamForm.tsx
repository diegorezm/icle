import { daysUntil, examUsesMockExams, type StudyKind, today } from "@icle/domain";
import { BottomSheet, Button, Field, Icon, QuestIcon, SelectField } from "@icle/ui";
import { type FormEvent, useState } from "react";
import type { Syllabus } from "../hooks/useSyllabus";
import { NewCampaignModal } from "./NewCampaignModal";

type Exam = NonNullable<Syllabus["view"]>["exam"];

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

/**
 * Cabeçalho estilizado da campanha em `/materias`, com nome em destaque,
 * placa estilizada de data alvo/contagem regressiva e modais de Editar e Nova campanha.
 */
export function ExamForm({ exam, syllabus }: { exam: Exam; syllabus: Syllabus }) {
  const [editOpen, setEditOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState(exam.name);
  const [role, setRole] = useState(exam.role);
  const [board, setBoard] = useState(exam.board ?? "");
  const [examDate, setExamDate] = useState(exam.examDate ?? "");
  const [hoursPerWeek, setHoursPerWeek] = useState(String(exam.hoursPerWeek));
  const [kind, setKind] = useState<StudyKind>(exam.kind ?? "exam");
  const [mockExams, setMockExams] = useState(examUsesMockExams(exam));

  const openEditModal = () => {
    setName(exam.name);
    setRole(exam.role);
    setBoard(exam.board ?? "");
    setExamDate(exam.examDate ?? "");
    setHoursPerWeek(String(exam.hoursPerWeek));
    setKind(exam.kind ?? "exam");
    setMockExams(examUsesMockExams(exam));
    setEditOpen(true);
  };

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    const hours = Number(hoursPerWeek);
    syllabus.saveExam({
      name: name.trim() || exam.name,
      role: role.trim(),
      board: board.trim() || undefined,
      examDate: examDate || undefined,
      kind,
      mockExamsEnabled: mockExams,
      ...(hours >= 1 && hours <= 112 ? { hoursPerWeek: hours } : {}),
    });
    setEditOpen(false);
  };

  const formattedDate = formatDateBr(exam.examDate);
  const remainingDays = exam.examDate ? daysUntil(exam.examDate, today()) : null;
  const countdownText =
    remainingDays === null
      ? null
      : remainingDays > 1
        ? `Faltam ${remainingDays} dias`
        : remainingDays === 1
          ? "Falta 1 dia"
          : remainingDays === 0
            ? "É hoje!"
            : "Data passada";

  return (
    <>
      <section
        aria-label={`Campanha ${exam.name}`}
        className="flex flex-none flex-wrap items-center justify-between gap-3 rounded-[12px] border-[2.5px] border-ink bg-paper-raised px-4 py-3 shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_18%,transparent)]"
      >
        {/* Identidade estilizada da preparação */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-[10px] border-2 border-ink bg-[var(--color-row-active)] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.22)]">
            <QuestIcon index={1} className="size-8" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg leading-tight font-extrabold tracking-tight text-ink sm:text-xl">
                {exam.name}
              </h1>
              <span className="rounded-chip border-[1.5px] border-ink bg-paper-sunken px-2 py-0.5 text-[11px] leading-none font-extrabold text-ink">
                {KIND_LABELS[exam.kind ?? "exam"]}
              </span>
              {exam.board?.trim() && (
                <span className="rounded-chip border-[1.5px] border-ink bg-teal-strong px-2 py-0.5 text-[11px] leading-none font-extrabold text-paper-raised">
                  {exam.board.trim()}
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-bold text-ink-muted">
              {exam.role.trim() && <span>{exam.role.trim()}</span>}
              {exam.role.trim() && <span aria-hidden="true">·</span>}
              <span className="inline-flex items-center gap-1 text-ink">
                <Icon name="glass" className="size-3.5 text-teal-strong" />
                {exam.hoursPerWeek} h/semana
              </span>
            </div>
          </div>
        </div>

        {/* Placa estilizada de Data Alvo + Ações em modal */}
        <div className="flex flex-wrap items-center gap-2.5">
          {formattedDate && (
            <div className="flex items-center gap-2 rounded-[10px] border-2 border-ink bg-card-now px-3 py-1.5 shadow-[inset_0_0_0_2px_var(--color-gold)]">
              <div className="leading-tight">
                <span className="block text-[10px] font-extrabold tracking-wider text-ink-muted uppercase">
                  Data alvo
                </span>
                <span className="font-mono text-sm font-extrabold tabular-nums text-ink">
                  {formattedDate}
                </span>
              </div>
              {countdownText && (
                <span className="rounded-chip border-[1.5px] border-ink bg-gold px-2 py-0.5 text-[11px] font-extrabold text-ink">
                  {countdownText}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Button variant="quiet" onClick={openEditModal}>
              <span className="flex items-center gap-1.5">
                <Icon name="pencil" className="size-4" />
                Editar campanha
              </span>
            </Button>
            <Button variant="gold" onClick={() => setNewOpen(true)}>
              <span className="flex items-center gap-1.5">
                <Icon name="plus" className="size-4" />
                Nova campanha
              </span>
            </Button>
          </div>
        </div>
      </section>

      {/* Modal: Editar campanha */}
      <BottomSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Editar campanha"
        description="Ajuste o nome, a data alvo, a meta semanal ou o tipo de estudo."
        wide
      >
        <form onSubmit={handleSave} className="flex flex-col gap-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Campanha" value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Objetivo ou foco" value={role} onChange={(e) => setRole(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Instituição ou banca" value={board} onChange={(e) => setBoard(e.target.value)} />
            <Field label="Data alvo" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            <Field
              label="Horas por semana"
              type="number"
              min={1}
              max={112}
              value={hoursPerWeek}
              onChange={(e) => setHoursPerWeek(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SelectField
              label="Tipo de estudo"
              value={kind}
              options={KIND_OPTIONS}
              onChange={(e) => setKind(e.target.value as StudyKind)}
              className="w-52"
            />
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={mockExams}
                onChange={(e) => setMockExams(e.target.checked)}
                className="size-4 accent-teal-strong"
              />
              Mostrar simulados (Chefe da volta)
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
            <Button
              variant="quiet"
              className="text-rose-strong"
              onClick={() => {
                setEditOpen(false);
                syllabus.askDelete("exam", exam.id, exam.name);
              }}
            >
              Excluir campanha
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="quiet" onClick={() => setEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Salvar alterações</Button>
            </div>
          </div>
        </form>
      </BottomSheet>

      {/* Modal: Nova campanha */}
      <NewCampaignModal
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreate={(input) => syllabus.createExam(input)}
      />
    </>
  );
}
