import {
  CATALOG_CATEGORIES,
  type CatalogCategory,
  EXAM_CATALOG,
  isDateKey,
  type StartExamInput,
  type StarterSubject,
  type StudyKind,
} from "@icle/domain";
import { BottomSheet, Button, Chip, Field, Notice, SelectField } from "@icle/ui";
import clsx from "clsx";
import { type FormEvent, useState } from "react";

const HOUR_OPTIONS = [6, 10, 15, 20, 30];

const KIND_OPTIONS: { value: StudyKind; label: string }[] = [
  { value: "general", label: "Estudo livre" },
  { value: "exam", label: "Prova ou concurso" },
  { value: "course", label: "Faculdade ou curso" },
  { value: "certification", label: "Certificação" },
];

/** Modal de criação de nova campanha direto em `/materias` (modelos prontos ou do zero). */
export function NewCampaignModal({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (input: StartExamInput) => void;
}) {
  const [mode, setMode] = useState<"template" | "scratch">("template");
  const [category, setCategory] = useState<CatalogCategory>("Concursos");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [board, setBoard] = useState<string | undefined>();
  const [kind, setKind] = useState<StudyKind>("exam");
  const [examDate, setExamDate] = useState("");
  const [hours, setHours] = useState(10);
  const [subjectsText, setSubjectsText] = useState("");
  const [templateSubjects, setTemplateSubjects] = useState<StarterSubject[]>([]);
  const [error, setError] = useState("");

  const reset = () => {
    setMode("template");
    setCategory("Concursos");
    setTemplateId(null);
    setName("");
    setRole("");
    setBoard(undefined);
    setKind("exam");
    setExamDate("");
    setHours(10);
    setSubjectsText("");
    setTemplateSubjects([]);
    setError("");
  };

  const pickTemplate = (id: string) => {
    const item = EXAM_CATALOG.find((e) => e.id === id);
    if (!item) return;
    setTemplateId(item.id);
    setName(item.name);
    setRole(item.role ?? "");
    setBoard(item.board);
    setKind(item.kind);
    setTemplateSubjects([...item.subjects]);
    setError("");
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!name.trim()) return setError("Informe o nome da campanha.");
    if (examDate && !isDateKey(examDate)) return setError("Use uma data alvo válida.");
    if (!(hours >= 1 && hours <= 112)) return setError("Escolha entre 1 e 112 horas por semana.");

    const extraSubjects: StarterSubject[] = subjectsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((subjectName) => ({ name: subjectName }));

    const subjects = mode === "template" ? [...templateSubjects, ...extraSubjects] : extraSubjects;
    if (!subjects.length) {
      return setError(
        mode === "template"
          ? "Escolha um modelo acima ou adicione matérias separadas por vírgula."
          : "Adicione pelo menos uma matéria (separe várias por vírgula).",
      );
    }

    onCreate({
      name: name.trim(),
      role: role.trim(),
      board: board?.trim() || undefined,
      kind,
      examDate: examDate || undefined,
      hoursPerWeek: hours,
      subjects,
    });
    reset();
    onOpenChange(false);
  };

  const templates = EXAM_CATALOG.filter((item) => item.category === category);

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
      title="Nova campanha"
      description="Escolha um modelo pronto ou monte uma campanha do zero."
      wide
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
        {error && <Notice tone="error">{error}</Notice>}

        <div className="inline-flex w-fit rounded-control border-2 border-ink bg-paper-sunken p-0.5 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => {
              setMode("template");
              setError("");
            }}
            className={clsx(
              "cursor-pointer rounded-sm px-3 py-1 transition-colors",
              mode === "template" ? "bg-paper-raised text-ink shadow-xs" : "text-ink-muted hover:text-ink",
            )}
          >
            Modelos prontos
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("scratch");
              setTemplateId(null);
              setTemplateSubjects([]);
              setBoard(undefined);
              setError("");
            }}
            className={clsx(
              "cursor-pointer rounded-sm px-3 py-1 transition-colors",
              mode === "scratch" ? "bg-paper-raised text-ink shadow-xs" : "text-ink-muted hover:text-ink",
            )}
          >
            Do zero
          </button>
        </div>

        {mode === "template" && (
          <div className="flex flex-col gap-2 rounded-control border-2 border-ink/30 bg-paper-sunken/70 p-3">
            <div className="flex flex-wrap gap-1.5">
              {CATALOG_CATEGORIES.map((cat) => (
                <Chip key={cat} pressed={category === cat} onClick={() => setCategory(cat)}>
                  {cat}
                </Chip>
              ))}
            </div>
            <div className="grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-3">
              {templates.map((item) => {
                const selected = item.id === templateId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => pickTemplate(item.id)}
                    className={clsx(
                      "cursor-pointer rounded-control border-2 px-2.5 py-2 text-left text-xs transition",
                      selected
                        ? "border-ink bg-[var(--color-row-active)] font-extrabold text-ink shadow-[0_2px_0_var(--color-ink)]"
                        : "border-ink/35 bg-paper-raised font-bold text-ink hover:border-ink",
                    )}
                  >
                    <span className="block truncate">{item.name}</span>
                    <span className="block truncate text-[11px] font-medium opacity-80">
                      {item.subjects.length} matérias
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Nome da campanha"
            placeholder="Ex.: Concurso PF, ENEM, Rust..."
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Field
            label="Objetivo ou foco (opcional)"
            placeholder="Ex.: Agente Administrativo"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField
            label="Tipo de estudo"
            value={kind}
            options={KIND_OPTIONS}
            onChange={(e) => setKind(e.target.value as StudyKind)}
          />
          <Field
            label="Data alvo (opcional)"
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />
          <Field
            label="Horas por semana"
            type="number"
            min={1}
            max={112}
            value={String(hours)}
            onChange={(e) => setHours(Number(e.target.value))}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-extrabold text-ink-muted">Atalhos:</span>
          {HOUR_OPTIONS.map((h) => (
            <Chip key={h} pressed={hours === h} onClick={() => setHours(h)}>
              {h} h/sem
            </Chip>
          ))}
        </div>

        <Field
          label={
            mode === "template" && templateSubjects.length > 0
              ? `Matérias extras (opcional · modelo já traz ${templateSubjects.length})`
              : "Matérias iniciais (separe por vírgula)"
          }
          placeholder="Ex.: Português, Raciocínio Lógico, Direito Constitucional"
          value={subjectsText}
          onChange={(e) => setSubjectsText(e.target.value)}
        />

        <div className="flex justify-end gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
          <Button variant="quiet" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit">Criar campanha</Button>
        </div>
      </form>
    </BottomSheet>
  );
}
