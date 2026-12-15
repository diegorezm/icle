import {
  Button,
  Chip,
  Crest,
  Field,
  IconButton,
  ListRow,
  Mascot,
  Notice,
  Sheet,
} from "@icle/ui";
import type { FormEvent } from "react";
import { HOUR_OPTIONS, KIND_OPTIONS, type useOnboarding } from "../hooks/useOnboarding";

const lines = {
  1: "Me conta o que você quer estudar e eu monto a jornada.",
  2: "Faltou um dia? Sem problema: a jornada espera por você.",
  3: "Essas são as matérias. Dá para ajustar tudo depois, em Matérias.",
} as const;

export function OnboardingView({ flow }: { flow: ReturnType<typeof useOnboarding> }) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (flow.step === 3) void flow.finish();
    else flow.next();
  };
  return (
    <div className="mx-auto grid max-w-3xl items-center gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
      <div className="hidden text-center md:block">
        <Mascot pose={flow.step === 3 ? "comemorando" : "parado"} className="w-44" />
        <Sheet className="mt-3 text-sm">{lines[flow.step]}</Sheet>
      </div>
      <Sheet title={`Passo ${flow.step} de 3`} headingLevel="h1">
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {flow.error && <Notice tone="error">{flow.error}</Notice>}
          {flow.step === 1 && <StepCampaign flow={flow} />}
          {flow.step === 2 && <StepHours flow={flow} />}
          {flow.step === 3 && <StepSubjects flow={flow} />}
          <div className="flex items-center justify-between gap-2">
            {flow.step > 1 ? (
              <Button variant="quiet" onClick={flow.back}>
                Voltar
              </Button>
            ) : (
              <span className="text-xs text-ink-muted">Dá para mudar tudo depois, em Matérias.</span>
            )}
            <Button type="submit">{flow.step === 3 ? "Montar jornada" : "Seguir"}</Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}

function StepCampaign({ flow }: { flow: ReturnType<typeof useOnboarding> }) {
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Como começar">
        <Chip pressed={flow.mode === "scratch"} onClick={flow.startFromScratch}>
          Começar do zero
        </Chip>
        <Chip pressed={flow.mode === "template"} onClick={() => flow.setMode("template")}>
          Usar modelo pronto
        </Chip>
      </div>

      {flow.mode === "template" && (
        <div className="flex flex-col gap-2.5 rounded-control border-2 border-rule bg-paper-sunken p-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Categoria de modelo">
            {flow.categories.map((cat) => (
              <Chip key={cat} pressed={flow.category === cat} onClick={() => flow.setCategory(cat)}>
                {cat}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Modelos prontos">
            {flow.templates.map((template) => (
              <Chip
                key={template.id}
                pressed={flow.selectedTemplateId === template.id}
                onClick={() => flow.pickTemplate(template.id)}
              >
                {template.name}
              </Chip>
            ))}
          </div>
          <p className="text-xs text-ink-muted">
            Os modelos já trazem matérias e assuntos iniciais. Você ajusta tudo depois.
          </p>
        </div>
      )}

      <Field
        label="O que você vai estudar?"
        placeholder="Ex.: TypeScript e Backend, Inglês, ENEM, INSS..."
        value={flow.name}
        onChange={(e) => flow.setName(e.target.value)}
        autoFocus
      />

      <div>
        <p className="mb-1.5 text-sm font-extrabold">Tipo de estudo</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo de estudo">
          {KIND_OPTIONS.map((opt) => (
            <Chip key={opt.value} pressed={flow.kind === opt.value} onClick={() => flow.setKind(opt.value)}>
              {opt.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Objetivo ou foco"
          placeholder="Ex.: Fluência, 1º semestre, Técnico"
          hint="Opcional."
          value={flow.role}
          onChange={(e) => flow.setRole(e.target.value)}
        />
        <Field
          label="Data alvo"
          type="date"
          hint="Opcional."
          value={flow.examDate}
          onChange={(e) => flow.setExamDate(e.target.value)}
        />
      </div>
    </>
  );
}

function StepHours({ flow }: { flow: ReturnType<typeof useOnboarding> }) {
  return (
    <>
      <p>Quantas horas por semana dá para estudar?</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Horas por semana">
        {HOUR_OPTIONS.map((h) => (
          <Chip key={h} pressed={flow.hours === h} onClick={() => flow.setHours(h)}>
            {h} h
          </Chip>
        ))}
      </div>
      <Field
        label="Ou outro número"
        type="number"
        min={1}
        max={112}
        value={flow.hours}
        onChange={(e) => flow.setHours(Number(e.target.value))}
        hint="Uma volta da jornada soma essa meta."
      />
    </>
  );
}

function StepSubjects({ flow }: { flow: ReturnType<typeof useOnboarding> }) {
  return (
    <>
      <div>
        {flow.subjects.map((subject, index) => (
          <ListRow
            key={subject.key}
            aside={
              <IconButton icon="trash" tone="danger" label={`Tirar ${subject.name}`} onClick={() => flow.removeSubject(subject.key)} />
            }
          >
            <span className="flex items-center gap-2">
              <Crest name={subject.name} index={index} size={26} showInitials={false} />
              <span>
                {subject.name}{" "}
                <span className="text-xs text-ink-muted">
                  {subject.topics.length ? `${subject.topics.length} assuntos` : "assuntos depois"}
                  {subject.questions
                    ? ` · ${subject.questions} questões`
                    : subject.weight
                      ? ` · peso ${subject.weight}`
                      : ""}
                </span>
              </span>
            </span>
          </ListRow>
        ))}
        {!flow.subjects.length && (
          <p className="text-sm text-ink-muted">
            Adicione as matérias ou temas abaixo. Você pode separar várias por vírgula.
          </p>
        )}
      </div>
      <div className="flex items-end gap-2">
        <Field
          className="flex-1"
          label="Nova matéria ou tema"
          placeholder="Ex.: React, TypeScript, SQL"
          value={flow.newSubject}
          onChange={(e) => flow.setNewSubject(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              flow.addSubject();
            }
          }}
        />
        <Button variant="quiet" onClick={flow.addSubject}>
          Pôr
        </Button>
      </div>
    </>
  );
}
