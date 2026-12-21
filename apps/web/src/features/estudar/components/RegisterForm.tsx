import { Button, Field, Notice, Tag, TextAreaField } from "@icle/ui";
import type { FormEvent } from "react";
import type { Study } from "../hooks/useStudy";

/** Registro da sessão: minutos, data, anotação e questões (destaque em "Questões", discreto nos demais tipos). */
export function RegisterForm({ study, onCancel }: { study: Study; onCancel?: () => void }) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void study.register();
  };
  const { form } = study;
  const isQuestions = study.active?.type === "Questões";
  const hasQuestionValues = form.questions !== "" || form.correct !== "";

  const questionFields = (
    <div className="grid grid-cols-2 gap-3">
      <Field
        label="Questões"
        type="number"
        min={0}
        inputMode="numeric"
        value={form.questions}
        onChange={(e) => study.setField("questions", e.target.value)}
      />
      <Field
        label="Acertos"
        type="number"
        min={0}
        inputMode="numeric"
        value={form.correct}
        onChange={(e) => study.setField("correct", e.target.value)}
      />
    </div>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      {study.error && <Notice tone="error">{study.error}</Notice>}
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Minutos"
          type="number"
          min={1}
          inputMode="numeric"
          value={form.minutes}
          onChange={(e) => study.setField("minutes", e.target.value)}
        />
        <Field
          label="Data"
          type="date"
          value={form.date}
          onChange={(e) => study.setField("date", e.target.value)}
        />
      </div>
      {isQuestions ? (
        questionFields
      ) : (
        <details
          open={hasQuestionValues}
          className="rounded-control border-2 border-rule bg-paper-sunken px-3 py-2"
        >
          <summary className="cursor-pointer text-xs font-extrabold text-ink-muted">
            Questões resolvidas nesta sessão (opcional)
          </summary>
          <div className="mt-2">{questionFields}</div>
        </details>
      )}
      <TextAreaField
        label="Onde parei / próximo passo"
        placeholder="Ex.: Parei na aula 4 — próximo passo: fazer exercícios 10 a 20 (opcional)"
        rows={2}
        value={form.note}
        onChange={(e) => study.setField("note", e.target.value)}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tag icon="coin">+{study.preview} XP</Tag>
        <div className="flex items-center gap-2">
          {onCancel && (
            <Button variant="quiet" onClick={onCancel}>
              Voltar
            </Button>
          )}
          <Button type="submit" disabled={study.submitting}>
            Registrar
          </Button>
        </div>
      </div>
    </form>
  );
}
