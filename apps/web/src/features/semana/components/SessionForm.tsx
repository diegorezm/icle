import { isDateKey, type SessionChange, type StudySession, today, validateSession } from "@icle/domain";
import { Button, Field, Notice, TextAreaField } from "@icle/ui";
import { type FormEvent, useState } from "react";

/** Corrige minutos, data, questões, acertos e anotação de uma sessão. */
export function SessionForm({
  session,
  onSave,
}: {
  session: StudySession;
  onSave: (id: string, change: SessionChange) => void;
}) {
  const [form, setForm] = useState({
    minutes: String(session.minutes),
    date: session.date,
    questions: session.questions !== undefined ? String(session.questions) : "",
    correct: session.correct !== undefined ? String(session.correct) : "",
    note: session.note ?? "",
  });
  const [error, setError] = useState("");
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const minutes = Number(form.minutes);
    const questions = form.questions !== "" ? Number(form.questions) : undefined;
    const correct = form.correct !== "" ? Number(form.correct) : undefined;
    const note = form.note.trim() || undefined;
    const problem = validateSession({ ...session, minutes, questions, correct, note });
    if (problem) return setError(problem);
    if (!isDateKey(form.date) || form.date > today()) return setError("Informe uma data válida até hoje.");
    onSave(session.id, { minutes, date: form.date, questions, correct, note });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Minutos" type="number" min={1} value={form.minutes} onChange={set("minutes")} />
        <Field label="Data" type="date" value={form.date} onChange={set("date")} />
        <Field label="Questões" type="number" min={0} value={form.questions} onChange={set("questions")} />
        <Field label="Acertos" type="number" min={0} value={form.correct} onChange={set("correct")} />
      </div>
      <TextAreaField label="Anotação" value={form.note} onChange={set("note")} />
      <p className="text-xs text-ink-muted">Para trocar matéria, assunto ou tipo, exclua e registre de novo.</p>
      <Button type="submit">Salvar</Button>
    </form>
  );
}
