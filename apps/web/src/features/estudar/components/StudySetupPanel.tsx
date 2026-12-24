import { POMODORO_PRESETS, type PomodoroMode } from "@global/timer/timerPrefs";
import { Button, Chip, Field, Icon, SelectField } from "@icle/ui";
import { type FormEvent, useState } from "react";
import type { Study } from "../hooks/useStudy";
import { StudyGuideCard } from "./StudyGuideCard";

const MODES: PomodoroMode[] = ["off", "25-5", "50-10"];

/** Controles de preparo da sessão: tipo, matéria/assunto, roteiro e Pomodoro. */
export function StudySetupPanel({
  study,
  guideDefaultOpen = false,
}: {
  study: Study;
  guideDefaultOpen?: boolean;
}) {
  const [addingTopic, setAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");
  const [newTopicNote, setNewTopicNote] = useState("");

  const createQuickTopic = (event: FormEvent) => {
    event.preventDefault();
    if (!newTopicName.trim()) return;
    study.addQuickTopic(newTopicName, newTopicNote);
    setNewTopicName("");
    setNewTopicNote("");
    setAddingTopic(false);
  };

  const soundLabel = study.prefs.sound ? "Som ligado" : "Som mudo";

  return (
    <div className="flex w-full flex-col gap-3 text-left">
      <div className="grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4" role="group" aria-label="Tipo de estudo">
        {study.types.map((type) => (
          <Chip key={type} pressed={study.active?.type === type} onClick={() => study.changeType(type)}>
            {type}
          </Chip>
        ))}
      </div>

      <div className="grid w-full gap-2.5 sm:grid-cols-2">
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
          className="flex w-full flex-col gap-2 rounded-control border-2 border-rule bg-paper-sunken p-3 text-left"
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

      <StudyGuideCard study={study} defaultOpen={guideDefaultOpen} />

      <div className="flex w-full flex-wrap items-center gap-1.5 rounded-control border border-rule bg-paper-sunken px-2.5 py-2">
        <span className="mr-1 text-xs font-extrabold text-ink-muted">Pomodoro:</span>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Modo Pomodoro">
          {MODES.map((mode) => (
            <Chip key={mode} pressed={study.prefs.pomodoro === mode} onClick={() => study.setPomodoro(mode)}>
              {POMODORO_PRESETS[mode].label}
            </Chip>
          ))}
        </div>
        <Chip pressed={study.prefs.sound} onClick={study.toggleSound}>
          {soundLabel}
        </Chip>
      </div>
    </div>
  );
}
