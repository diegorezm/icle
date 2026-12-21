import { formatStartMinute, parseStartMinute, SCHEDULE_BLOCK_KINDS, type ScheduleBlockKind } from "@icle/domain";
import { BottomSheet, Button, Field, SelectField } from "@icle/ui";
import { useState } from "react";
import type { CalendarBlockView, ScheduleCalendarController } from "./useScheduleCalendar";

const KIND_LABELS: Record<ScheduleBlockKind, string> = {
  cycle: "Bloco do ciclo",
  review: "Revisões",
  practice: "Prática / Questões",
  mock: "Simulado",
};

const DURATION_OPTIONS = [15, 30, 45, 50, 60, 75, 90, 120, 150, 180].map((m) => ({
  value: String(m),
  label: m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}` : `${m} min`,
}));

export function ScheduleBlockDialog({
  view,
  cal,
  onStartComplete,
}: {
  view: CalendarBlockView;
  cal: ScheduleCalendarController;
  onStartComplete?: () => void;
}) {
  const { block } = view;
  const [date, setDate] = useState(block.date);
  const [time, setTime] = useState(formatStartMinute(block.startMinute));
  const [duration, setDuration] = useState(String(block.durationMinutes));
  const [kind, setKind] = useState<ScheduleBlockKind>(block.kind);
  const [subjectId, setSubjectId] = useState(block.subjectId ?? "");
  const [title, setTitle] = useState(block.title ?? "");
  const [note, setNote] = useState(block.note ?? "");
  const [error, setError] = useState("");

  const subjects = cal.model?.subjects ?? [];

  const save = () => {
    const startMinute = parseStartMinute(time);
    if (startMinute === null) return setError("Use o formato HH:MM (ex.: 08:30).");
    setError("");
    cal.updateBlock(block.id, {
      date,
      startMinute,
      durationMinutes: Number(duration) || block.durationMinutes,
      kind,
      subjectId: subjectId || undefined,
      title,
      note,
    });
  };

  return (
    <BottomSheet open onOpenChange={(o) => !o && cal.closeBlock()} title={view.label}>
      <div className="flex flex-col gap-3">
        {view.done ? (
          <p className="rounded-control border-2 border-green-strong bg-card-done px-3 py-2 text-sm font-bold text-green-strong">
            {view.actualMinutes !== undefined && view.actualMinutes !== block.durationMinutes
              ? `Bloco concluído: ${view.actualMinutes} min estudados (${block.durationMinutes} min previstos).`
              : `Bloco concluído (${view.actualMinutes ?? block.durationMinutes} min).`}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              className="flex-1"
              onClick={() => {
                onStartComplete?.();
                cal.startStudy(view);
              }}
            >
              Partir agora
            </Button>
            {cal.canOpenPomolotl && block.subjectId && (
              <Button variant="quiet" onClick={() => cal.openInPomolotl(view)}>
                Pomolotl
              </Button>
            )}
            <Button variant="quiet" onClick={() => cal.moveToTomorrow(block)}>
              Amanhã
            </Button>
          </div>
        )}

        {!view.done && (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Data" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <Field label="Início" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              <SelectField
                label="Duração"
                value={DURATION_OPTIONS.some((o) => o.value === duration) ? duration : "60"}
                onChange={(e) => setDuration(e.target.value)}
                options={DURATION_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <SelectField
                label="Tipo"
                value={kind}
                onChange={(e) => setKind(e.target.value as ScheduleBlockKind)}
                options={SCHEDULE_BLOCK_KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))}
              />
              <SelectField
                label="Matéria"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                options={[
                  { value: "", label: "Sem matéria fixa" },
                  ...subjects.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
            </div>

            <Field
              label="Rótulo opcional"
              placeholder="Ex.: Revisões vencidas, Questões da banca..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Field
              label="Nota curta"
              placeholder="Capítulo, aula ou meta deste horário..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            {error && <p className="text-xs font-bold text-rose-strong">{error}</p>}

            <div className="flex gap-2 pt-1">
              <Button variant="quiet" onClick={() => cal.removeBlock(block.id)}>
                Remover
              </Button>
              <Button variant="gold" className="flex-1" onClick={save}>
                Salvar
              </Button>
            </div>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
