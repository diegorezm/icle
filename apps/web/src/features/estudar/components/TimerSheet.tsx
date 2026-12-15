import { POMODORO_PRESETS, type PomodoroMode } from "@global/timer/timerPrefs";
import { Button, buttonClass, Chip, Crest, Field, Icon, Notice, SelectField, Sheet, toRoman } from "@icle/ui";
import { type FormEvent, useState } from "react";
import type { Study } from "../hooks/useStudy";
import { StudyGuideCard } from "./StudyGuideCard";

const MODES: PomodoroMode[] = ["off", "25-5", "50-10"];

/** Folha do cronômetro: o que está sendo estudado, guia do bloco, relógio, Pomodoro e controles. */
export function TimerSheet({ study }: { study: Study }) {
  const [addingTopic, setAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");
  const [newTopicNote, setNewTopicNote] = useState("");

  const title = study.blockNumeral
    ? `Bloco ${toRoman(study.blockNumeral)} · ${study.subject?.name ?? ""}`
    : study.active?.type === "Revisão"
      ? "Revisão"
      : "Estudo livre";

  const createQuickTopic = (event: FormEvent) => {
    event.preventDefault();
    if (!newTopicName.trim()) return;
    study.addQuickTopic(newTopicName, newTopicNote);
    setNewTopicName("");
    setNewTopicNote("");
    setAddingTopic(false);
  };

  return (
    <Sheet title={title} headingLevel="h1">
      <div className="flex flex-col items-center gap-4 text-center">
        {study.subject && (
          <div className="flex items-center gap-3 text-left">
            <Crest name={study.subject.name} index={study.subjectIndex} />
            <div>
              <b className="font-extrabold">{study.subject.name}</b>
              <div className="text-sm text-ink-muted">{study.topic ?? "Escolha um assunto"}</div>
            </div>
          </div>
        )}
        <div className="font-title text-[84px] leading-[.9]" role="timer" aria-live="off">
          {study.clock}
        </div>
        <p className="-mt-2 text-sm text-ink-muted">
          {study.plannedMinutes ? `de ${study.plannedMinutes} min planejados` : "sem tempo planejado"}
          {study.pomodoroStatus && !study.pomodoroStatus.onBreak ? ` · ${study.pomodoroStatus.label}` : ""}
        </p>

        {study.pomodoroStatus?.onBreak && (
          <Notice>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span>{study.pomodoroStatus.label}</span>
              <Button variant="quiet" onClick={study.resume}>
                Retomar estudo
              </Button>
            </div>
          </Notice>
        )}

        {study.pomodoroStatus && !study.pomodoroStatus.onBreak && study.pomodoroStatus.suggestBreak && (
          <Notice>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span>Bloco de foco completo!</span>
              <Button variant="gold" onClick={study.startBreak}>
                Pausar {study.breakMinutes} min
              </Button>
            </div>
          </Notice>
        )}

        <StudyGuideCard study={study} />

        <div className="flex flex-wrap justify-center gap-2">
          {!study.started && (
            <Button onClick={study.start}>
              <span className="flex items-center gap-1.5">
                <Icon name="play" className="size-4" /> Começar
              </span>
            </Button>
          )}
          {study.started && study.running && (
            <Button variant="quiet" onClick={study.pause}>
              <span className="flex items-center gap-1.5">
                <Icon name="pause" className="size-4" /> Pausar
              </span>
            </Button>
          )}
          {study.started && !study.running && (
            <Button variant="quiet" onClick={study.resume}>
              <span className="flex items-center gap-1.5">
                <Icon name="play" className="size-4" /> Continuar
              </span>
            </Button>
          )}
          {study.started && study.breakMinutes > 0 && !study.pomodoroStatus?.onBreak && (
            <Button variant="quiet" onClick={study.startBreak}>
              Pausa ({study.breakMinutes} min)
            </Button>
          )}
          <Button variant={study.started ? "primary" : "quiet"} onClick={study.openRegister}>
            Registrar
          </Button>
          {study.pomolotlUrl && (
            <a href={study.pomolotlUrl} className={buttonClass("quiet")}>
              Abrir no Pomolotl
            </a>
          )}
        </div>

        <div className="grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4" role="group" aria-label="Tipo de estudo">
          {study.types.map((type) => (
            <Chip key={type} pressed={study.active?.type === type} onClick={() => study.changeType(type)}>
              {type}
            </Chip>
          ))}
        </div>

        <div className="grid w-full gap-3 text-left sm:grid-cols-2">
          {!study.blockNumeral && (
            <SelectField
              label="Matéria"
              value={study.active?.subjectId ?? ""}
              onChange={(e) => study.changeSubject(e.target.value)}
              options={study.subjects.map((s) => ({ value: s.id, label: s.name }))}
            />
          )}
          <div className={study.blockNumeral ? "flex items-end gap-2 sm:col-span-2" : "flex items-end gap-2"}>
            <SelectField
              className="min-w-0 flex-1"
              label="Assunto"
              value={study.active?.topicId ?? ""}
              onChange={(e) => study.changeTopic(e.target.value)}
              options={study.topics.map((t) => ({ value: t.id, label: t.label }))}
            />
            {study.subject && (
              <Button variant="quiet" onClick={() => setAddingTopic((v) => !v)}>
                <span className="flex items-center gap-1">
                  <Icon name="plus" className="size-4" /> Novo
                </span>
              </Button>
            )}
          </div>
        </div>

        {addingTopic && study.subject && (
          <form
            onSubmit={createQuickTopic}
            className="flex w-full flex-col gap-2 rounded border-2 border-rule bg-paper-sunken p-3 text-left"
          >
            <div className="grid gap-2 sm:grid-cols-2">
              <Field
                label={`Novo assunto em ${study.subject.name}`}
                placeholder="Ex.: Sintaxe ou Aula 3"
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
                autoFocus
              />
              <Field
                label="Roteiro ou link (opcional)"
                placeholder="Ex.: Cap. 2 ou https://..."
                value={newTopicNote}
                onChange={(e) => setNewTopicNote(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="quiet" onClick={() => setAddingTopic(false)}>
                Cancelar
              </Button>
              <Button type="submit">Criar e selecionar</Button>
            </div>
          </form>
        )}

        <div className="flex w-full flex-wrap items-center justify-center gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
          <span className="text-xs font-bold text-ink-muted">Pomodoro:</span>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Modo Pomodoro">
            {MODES.map((mode) => (
              <Chip key={mode} pressed={study.prefs.pomodoro === mode} onClick={() => study.setPomodoro(mode)}>
                {POMODORO_PRESETS[mode].label}
              </Chip>
            ))}
          </div>
          <Chip pressed={study.prefs.sound} onClick={study.toggleSound}>
            {study.prefs.sound ? "Som ligado" : "Som mudo"}
          </Chip>
        </div>

        <p className="hidden text-xs text-ink-muted sm:block">
          Atalhos: Espaço para iniciar ou pausar · R para registrar
        </p>

        <div className="flex flex-wrap justify-center gap-4 text-sm text-ink-muted">
          {study.blockNumeral > 0 && !study.started && (
            <button type="button" onClick={study.goFree} className="min-h-11 underline">
              Estudar outra coisa
            </button>
          )}
          {study.started && !study.confirmingDiscard && (
            <button type="button" onClick={() => study.setConfirmingDiscard(true)} className="min-h-11 underline">
              Descartar o cronômetro
            </button>
          )}
          {study.started && study.confirmingDiscard && (
            <span className="flex flex-wrap items-center justify-center gap-2">
              <span className="font-bold text-ink">Descartar o tempo medido?</span>
              <Button variant="quiet" onClick={() => study.setConfirmingDiscard(false)}>
                Manter
              </Button>
              <Button variant="quiet" className="text-rose-strong" onClick={study.discard}>
                Descartar
              </Button>
            </span>
          )}
        </div>
      </div>
    </Sheet>
  );
}
