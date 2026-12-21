import {
  formatStartMinute,
  parseStartMinute,
  SCHEDULE_BLOCK_KINDS,
  type ScheduleBlockKind,
} from "@icle/domain";
import { formatDuration, formatShortDate } from "@global/utils/format";
import {
  Badge,
  BottomSheet,
  Button,
  Chip,
  Crest,
  Field,
  Icon,
  SelectField,
  Stamp,
  Tag,
} from "@icle/ui";
import clsx from "clsx";
import { useState } from "react";
import { useBlockBriefing } from "./useBlockBriefing";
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

/**
 * Dossiê lateral do bloco agendado: mostra o contexto real da matéria (cobertura,
 * aproveitamento, assunto sugerido, onde parou, roteiro/links e revisões pendentes),
 * além de aba dedicada para reagendar/editar o bloco.
 */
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
  const [tab, setTab] = useState<"briefing" | "editar">("briefing");
  const [date, setDate] = useState(block.date);
  const [time, setTime] = useState(formatStartMinute(block.startMinute));
  const [duration, setDuration] = useState(String(block.durationMinutes));
  const [kind, setKind] = useState<ScheduleBlockKind>(block.kind);
  const [subjectId, setSubjectId] = useState(block.subjectId ?? "");
  const [topicId, setTopicId] = useState(block.topicId ?? "");
  const [title, setTitle] = useState(block.title ?? "");
  const [note, setNote] = useState(block.note ?? "");
  const [error, setError] = useState("");

  const subjects = cal.model?.subjects ?? [];
  const durationNum = Number(duration) || block.durationMinutes;
  const briefing = useBlockBriefing({
    subjectId: subjectId || undefined,
    topicId: topicId || undefined,
    durationMinutes: durationNum,
  });

  const save = () => {
    const startMinute = parseStartMinute(time);
    if (startMinute === null) return setError("Use o formato HH:MM (ex.: 08:30).");
    setError("");
    cal.updateBlock(block.id, {
      date,
      startMinute,
      durationMinutes: durationNum,
      kind,
      subjectId: subjectId || undefined,
      topicId: topicId || undefined,
      title,
      note,
    });
  };

  const changeTopicInline = (nextTopicId: string) => {
    setTopicId(nextTopicId);
    cal.patchBlock(block.id, { topicId: nextTopicId || undefined });
  };

  const launchStudy = () => {
    onStartComplete?.();
    const resolvedTopic = topicId || briefing.subject?.activeTopic?.id;
    cal.startStudy({
      ...view,
      block: { ...block, topicId: resolvedTopic },
    });
  };

  const sub = briefing.subject;

  return (
    <BottomSheet open onOpenChange={(o) => !o && cal.closeBlock()} title={view.label} side>
      <div className="flex flex-col gap-4">
        {/* Abas do Dossiê (quando pendente) */}
        {!view.done && (
          <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-dashed border-rule pb-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Visão do bloco">
              <Chip pressed={tab === "briefing"} onClick={() => setTab("briefing")}>
                Dossiê da missão
              </Chip>
              <Chip pressed={tab === "editar"} onClick={() => setTab("editar")}>
                Ajustar horário
              </Chip>
            </div>
            <Tag icon="coin">+{briefing.xpPreview} XP</Tag>
          </div>
        )}

        {tab === "briefing" || view.done ? (
          <>
            {/* Faixa de status / horário */}
            <div
              className={clsx(
                "flex flex-wrap items-center justify-between gap-2 rounded-control border-2 px-3 py-2 text-xs font-extrabold",
                view.done
                  ? "border-green-strong bg-card-done text-green-strong"
                  : "border-ink bg-paper-sunken text-ink",
              )}
            >
              <span className="flex items-center gap-1.5">
                <Icon name="glass" className="size-4" />
                <span>
                  {formatShortDate(block.date)} · {view.timeLabel} · {view.durationLabel}
                </span>
                <span className="font-bold opacity-75">· {KIND_LABELS[block.kind]}</span>
              </span>
              {view.done ? (
                <Stamp>Concluída</Stamp>
              ) : (
                <button
                  type="button"
                  onClick={() => setTab("editar")}
                  className="text-teal-strong underline hover:text-ink"
                >
                  Editar
                </button>
              )}
            </div>

            {/* Cartão da Matéria (Atributo RPG) */}
            {sub ? (
              <section className="rounded-control border-2 border-ink bg-paper-raised p-3.5 shadow-[0_2px_0_var(--color-ink)]">
                <div className="flex items-start gap-3">
                  <Crest name={sub.name} index={sub.index} size={46} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3 className="text-base font-extrabold leading-tight text-ink">{sub.name}</h3>
                      <Badge>peso {sub.weight}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-ink-muted">
                      {sub.totalMinutes > 0
                        ? `${formatDuration(sub.totalMinutes)} acumuladas em ${sub.sessionsCount} ${sub.sessionsCount === 1 ? "sessão" : "sessões"}`
                        : "Primeira sessão nesta matéria"}
                    </p>
                  </div>
                </div>

                {/* Barras COB e APR estilo Party */}
                <div className="mt-3 grid grid-cols-1 gap-2 border-t border-dashed border-rule pt-3 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-extrabold">
                      <span className="text-green-strong">COBERTURA</span>
                      <span className="text-ink">
                        {sub.coverage}% ({sub.studiedCount}/{sub.totalTopics})
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-sm border border-ink bg-paper-sunken">
                      <div className="h-full bg-green-strong" style={{ width: `${sub.coverage}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] font-extrabold">
                      <span className={sub.accuracy !== null && sub.accuracy < 70 ? "text-rose-strong" : "text-teal-strong"}>
                        APROVEITAMENTO
                      </span>
                      <span className="text-ink">
                        {sub.accuracy !== null ? `${sub.accuracy}% (${sub.questions}q)` : "sem questões"}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-sm border border-ink bg-paper-sunken">
                      <div
                        className={clsx(
                          "h-full",
                          sub.accuracy === null
                            ? "bg-rule"
                            : sub.accuracy < 70
                              ? "bg-rose-strong"
                              : "bg-teal-strong",
                        )}
                        style={{ width: `${sub.accuracy ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-control border-2 border-ink bg-paper-raised p-3.5 text-sm text-ink-muted">
                <p className="font-bold text-ink">{KIND_LABELS[block.kind]}</p>
                <p className="mt-1 text-xs">
                  {block.kind === "review"
                    ? "Bloco dedicado a zerar suas revisões vencidas do dia."
                    : block.kind === "mock"
                      ? "Prova completa para enfrentar o Chefe da volta e medir evolução."
                      : "Horário livre sem matéria fixa. Você pode vincular uma matéria em Ajustar horário."}
                </p>
              </section>
            )}

            {/* Assunto em foco + Sugestão de estudo */}
            {sub && sub.topics.length > 0 && (
              <section className="flex flex-col gap-2.5 rounded-control border-2 border-ink bg-card-now p-3.5 shadow-[inset_0_0_0_2px_var(--color-gold)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                    Assunto deste bloco
                  </span>
                  {sub.isSuggestedTopic && (
                    <span className="rounded-sm bg-gold px-1.5 py-0.5 text-[10px] font-extrabold text-ink">
                      Sugerido pelo ciclo
                    </span>
                  )}
                </div>

                {view.done ? (
                  <p className="text-sm font-extrabold text-ink">
                    {sub.activeTopic?.label ?? view.topicLabel ?? "Assunto estudado"}
                  </p>
                ) : (
                  <SelectField
                    label="Escolha o assunto"
                    value={topicId || sub.activeTopic?.id || ""}
                    onChange={(e) => changeTopicInline(e.target.value)}
                    options={sub.topics.map((t) => ({
                      value: t.id,
                      label: `${t.studied ? "✓ " : ""}${t.label}`,
                    }))}
                  />
                )}

                {sub.suggestion && !view.done && (
                  <div className="flex items-start gap-2 rounded-control border border-ink/30 bg-paper-raised px-2.5 py-2 text-xs">
                    <Icon name="star" className="mt-0.5 size-3.5 text-gold-strong" />
                    <p className="text-ink">
                      <b className="font-extrabold">Sugestão: {sub.suggestion.type}</b>
                      <span className="text-ink-muted"> · {sub.suggestion.reason}</span>
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Onde você parou + Roteiro & Links */}
            {sub && (sub.lastSession || sub.topicNote || sub.subjectNote || block.note) && (
              <section className="flex flex-col gap-2.5 rounded-control border-2 border-rule bg-paper-sunken p-3.5 text-xs">
                {block.note && (
                  <div>
                    <span className="font-extrabold uppercase tracking-wider text-ink-muted">Nota do horário</span>
                    <p className="mt-0.5 font-bold text-ink">{block.note}</p>
                  </div>
                )}

                {sub.lastSession && (
                  <div className={clsx(block.note && "border-t border-dashed border-rule pt-2")}>
                    <span className="font-extrabold uppercase tracking-wider text-ink-muted">Onde você parou</span>
                    <p className="mt-0.5 text-ink">
                      <b className="font-extrabold">{sub.lastSession.when}</b> · {sub.lastSession.type} (
                      {formatDuration(sub.lastSession.minutes)})
                      {sub.lastSession.accuracy !== undefined ? ` · ${sub.lastSession.accuracy}% de acertos` : ""}
                      {!sub.lastSession.isSameTopic && sub.lastSession.topicName
                        ? ` · em ${sub.lastSession.topicName}`
                        : ""}
                    </p>
                    {sub.lastSession.note && (
                      <p className="mt-1 whitespace-pre-line rounded border border-rule bg-paper-raised px-2.5 py-1.5 italic text-ink">
                        “{sub.lastSession.note}”
                      </p>
                    )}
                  </div>
                )}

                {(sub.topicNote || sub.subjectNote) && (
                  <div
                    className={clsx(
                      (block.note || sub.lastSession) && "border-t border-dashed border-rule pt-2",
                    )}
                  >
                    <span className="font-extrabold uppercase tracking-wider text-ink-muted">Roteiro e material</span>
                    {sub.topicNote && (
                      <p className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{sub.topicNote}</p>
                    )}
                    {sub.subjectNote && (
                      <p className="mt-1 whitespace-pre-line leading-relaxed text-ink-muted">{sub.subjectNote}</p>
                    )}
                    {sub.links.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {sub.links.map((link) => (
                          <a
                            key={link.href}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-control border-2 border-ink bg-paper-raised px-2.5 text-xs font-extrabold text-teal-strong no-underline hover:bg-card-now"
                          >
                            <Icon name="book" className="size-3.5" />
                            Abrir {link.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Revisões pendentes desta matéria */}
            {sub && sub.dueReviews.length > 0 && !view.done && (
              <section className="rounded-control border-2 border-rose-strong bg-paper-raised p-3 text-xs">
                <div className="flex items-center justify-between font-extrabold text-rose-strong">
                  <span className="flex items-center gap-1.5">
                    <Icon name="scroll" className="size-4" />
                    {sub.dueReviews.length}{" "}
                    {sub.dueReviews.length === 1 ? "revisão vencida" : "revisões vencidas"} em {sub.name}
                  </span>
                </div>
                <ul className="mt-1.5 space-y-1">
                  {sub.dueReviews.slice(0, 3).map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2 text-ink">
                      <span className="truncate font-bold">{r.topicName}</span>
                      <span className="flex-none text-[11px] font-extrabold text-rose-strong">
                        {r.stage}ª rev.{r.late ? " · atrasada" : " · hoje"}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Ações principais do Dossiê */}
            {!view.done && (
              <div className="sticky bottom-0 -mx-1 flex flex-wrap gap-2 border-t-[1.5px] border-dashed border-rule bg-paper pt-3">
                <Button className="flex-1" onClick={launchStudy}>
                  <span className="flex items-center justify-center gap-1.5">
                    <Icon name="sword" className="size-4" /> Partir agora
                  </span>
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
          </>
        ) : (
          /* Aba 2: Formulário limpo para reagendar / editar o bloco */
          <div className="flex flex-col gap-3">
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
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setTopicId("");
                }}
                options={[
                  { value: "", label: "Sem matéria fixa" },
                  ...subjects.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
            </div>

            {sub && sub.topics.length > 0 && (
              <SelectField
                label="Assunto (opcional)"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                options={[
                  { value: "", label: "Sugerido automaticamente pelo ciclo" },
                  ...sub.topics.map((t) => ({ value: t.id, label: t.label })),
                ]}
              />
            )}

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

            <div className="flex gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
              <Button variant="quiet" onClick={() => cal.removeBlock(block.id)}>
                Remover
              </Button>
              <Button variant="gold" className="flex-1" onClick={save}>
                Salvar alterações
              </Button>
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
