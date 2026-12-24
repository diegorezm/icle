import {
  BottomSheet,
  Button,
  buttonClass,
  Chip,
  Crest,
  Field,
  FlourishHeading,
  IconButton,
  ListRow,
  Mascot,
  SelectField,
  Sheet,
  Tag,
  XpBar,
} from "@icle/ui";
import { useLayout } from "@global/hooks/useLayout";
import { useScheduleCalendar } from "@global/schedule/useScheduleCalendar";
import { WeekCalendar } from "@global/schedule/WeekCalendar";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import type { WeekScreen } from "../hooks/useWeek";
import { SessionForm } from "./SessionForm";

const DOW = ["S", "T", "Q", "Q", "S", "S", "D"];

export function WeekView({ week }: { week: WeekScreen }) {
  const { mobile } = useLayout();
  const { view } = week;
  const [tab, setTab] = useState<"agenda" | "resumo">("agenda");
  const cal = useScheduleCalendar();
  if (!view)
    return (
      <Sheet title="Semana" headingLevel="h1" className="mx-auto max-w-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <Mascot pose="dormindo" className="w-32" />
          <p>Monte sua campanha para acompanhar a semana.</p>
          <Link to="/comecar" className={buttonClass()}>
            Começar
          </Link>
        </div>
      </Sheet>
    );

  const summary = (
    <Sheet title={view.label} headingLevel="h1">
      <div className="mb-2 flex items-center justify-between gap-2">
        <IconButton icon="back" label="Semana anterior" onClick={week.previous} />
        <span className="text-center">
          <b className="font-title text-[40px] leading-none">{view.studied}</b>{" "}
          <span className="text-sm text-ink-muted">
            de {view.target} · {view.percent}%
          </span>
        </span>
        <IconButton icon="back" className="rotate-180" label="Semana seguinte" disabled={view.isCurrent} onClick={week.next} />
      </div>
      <div className="mt-2 grid h-[110px] grid-cols-7 items-end gap-2 border-b-2 border-ink" role="img" aria-label={`Minutos por dia: ${view.days.map((d) => d.minutes).join(", ")}`}>
        {view.days.map((day) => (
          <i
            key={day.date}
            className={clsx("block rounded-t-sm", day.minutes > 0 && "border-2 border-b-0 border-ink", day.minutes > 0 && (day.today ? "bg-gold" : "bg-teal"))}
            style={{ height: `${day.height}%` }}
          />
        ))}
      </div>
      <div className="mt-0.5 grid grid-cols-7 gap-2 text-center text-xs text-ink-muted">
        {DOW.map((d, i) => (
          <span key={i} className={clsx(view.days[i]?.today && "font-extrabold text-ink")}>
            {d}
          </span>
        ))}
      </div>
    </Sheet>
  );

  const subjects = (
    <Sheet
      title="Matérias"
      tone="gold"
      ribbonSize="sm"
      className={mobile ? "pt-[26px]" : "flex min-h-0 flex-1 flex-col pt-[26px]"}
    >
      <div className={mobile ? undefined : "min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"}>
        {view.subjects.map((s) => (
          <ListRow key={s.id} aside={<span className="text-xs text-ink-muted">{s.studied} / {s.target}</span>}>
            <span className="flex items-center gap-2">
              <Crest name={s.name} index={s.index} size={24} showInitials={false} />
              <span className="min-w-0 flex-1">
                {s.name} {s.behind && <b className="text-xs text-rose-strong">atrasada</b>}
                <XpBar value={s.progress} label={`${s.name}: ${s.studied} de ${s.target}`} className="mt-0.5 h-3" />
              </span>
            </span>
          </ListRow>
        ))}
      </div>
    </Sheet>
  );

  const sessions = (
    <Sheet
      title="Sessões"
      tone="gold"
      ribbonSize="sm"
      className={mobile ? "pt-[26px]" : "flex h-full min-h-0 flex-col pt-[26px]"}
    >
      {view.totalSessions > 0 && (
        <div className="mb-3 flex flex-none flex-col gap-2 border-b-[1.5px] border-dashed border-rule pb-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field
              label="Buscar nas sessões"
              type="search"
              placeholder="Assunto ou anotação..."
              value={week.search}
              onChange={(e) => week.setSearch(e.target.value)}
            />
            <SelectField
              label="Matéria"
              value={week.subjectFilter}
              onChange={(e) => week.setSubjectFilter(e.target.value)}
              options={[
                { value: "", label: "Todas as matérias" },
                ...view.allSubjects.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por tipo">
            <Chip pressed={week.typeFilter === ""} onClick={() => week.setTypeFilter("")}>
              Todos
            </Chip>
            {week.types.map((type) => (
              <Chip
                key={type}
                pressed={week.typeFilter === type}
                onClick={() => week.setTypeFilter(week.typeFilter === type ? "" : type)}
              >
                {type}
              </Chip>
            ))}
            {week.hasFilters && (
              <button
                type="button"
                onClick={week.clearFilters}
                className="ml-auto min-h-9 px-2 text-xs font-bold text-teal-strong underline"
              >
                Limpar filtros
              </button>
            )}
          </div>
        </div>
      )}
      <div className={mobile ? undefined : "min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"}>
        {view.sessions.length ? (
          view.sessions.map((s) => (
            <ListRow
              key={s.id}
              aside={
                <span className="flex items-center">
                  <Tag icon="glass">{s.minutes} min</Tag>
                  <IconButton icon="pencil" label="Corrigir sessão" onClick={() => week.edit(s.id)} />
                  <IconButton icon="trash" tone="danger" label="Excluir sessão" onClick={() => week.askDelete(s.id)} />
                </span>
              }
            >
              <span className="flex gap-2">
                <span className="w-8 text-xs text-ink-muted">{s.weekday}</span>
                <span className="min-w-0">
                  <b className="font-extrabold">{s.subject}</b> · {s.topic}
                  <span className="block text-xs text-ink-muted">
                    {s.type}
                    {s.questions ? ` · ${s.correct ?? 0}/${s.questions} acertos` : ""}
                  </span>
                  {s.note && <span className="mt-0.5 block text-xs text-ink-muted italic">{s.note}</span>}
                </span>
              </span>
            </ListRow>
          ))
        ) : (
          <p className="text-sm text-ink-muted">
            {week.hasFilters ? "Nenhuma sessão corresponde a esse filtro." : "Nenhuma sessão nesta semana."}
          </p>
        )}
      </div>
    </Sheet>
  );

  return (
    <div className={mobile ? "flex flex-col gap-3.5" : "flex h-full min-h-0 flex-col gap-3"}>
      <div className="flex flex-none flex-wrap items-center justify-between gap-2">
        <FlourishHeading title={tab === "agenda" ? "Agenda da Semana" : "Resumo da Semana"} as="h1" />
        <div
          className="inline-flex rounded-control border-2 border-ink bg-paper-sunken p-0.5 text-xs font-extrabold"
          role="tablist"
          aria-label="Visões da semana"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "agenda"}
            onClick={() => setTab("agenda")}
            className={clsx(
              "cursor-pointer rounded-sm px-3 py-1 transition-colors",
              tab === "agenda" ? "bg-paper-raised text-ink shadow-xs" : "text-ink-muted hover:text-ink",
            )}
          >
            Agenda de blocos
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "resumo"}
            onClick={() => setTab("resumo")}
            className={clsx(
              "cursor-pointer rounded-sm px-3 py-1 transition-colors",
              tab === "resumo" ? "bg-paper-raised text-ink shadow-xs" : "text-ink-muted hover:text-ink",
            )}
          >
            Resumo e sessões
          </button>
        </div>
      </div>

      {tab === "agenda" ? (
        <div
          className={clsx(
            "rounded-[12px] border-2 border-ink bg-paper-raised p-3",
            !mobile && "flex min-h-0 flex-1 flex-col",
          )}
        >
          <WeekCalendar cal={cal} fillHeight />
        </div>
      ) : mobile ? (
        <div className="flex flex-col gap-[26px]">
          {summary}
          {sessions}
          {subjects}
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-[18px] lg:grid-cols-2">
          <div className="flex min-h-0 flex-col gap-5">
            <div className="flex-none">{summary}</div>
            {subjects}
          </div>
          {sessions}
        </div>
      )}
      <BottomSheet open={Boolean(week.editing)} onOpenChange={(o) => !o && week.edit(null)} title="Corrigir sessão">
        {week.editing && <SessionForm key={week.editing.id} session={week.editing} onSave={week.save} />}
      </BottomSheet>
      <BottomSheet
        open={Boolean(week.deleting)}
        onOpenChange={(o) => !o && week.askDelete(null)}
        title="Excluir sessão?"
        description="O assunto, as revisões que ela agendou e a jornada voltam como estavam antes dela. O XP se corrige sozinho."
      >
        <div className="flex gap-2">
          <Button variant="quiet" className="flex-1" onClick={() => week.askDelete(null)}>
            Cancelar
          </Button>
          <Button className="flex-1" onClick={week.confirmDelete}>
            Excluir
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
