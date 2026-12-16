import { Button, subjectBackground } from "@icle/ui";
import clsx from "clsx";
import { useState } from "react";
import type { HomeViewModel, OverviewBlockChip } from "../hooks/useHome";

function chipClass(item: OverviewBlockChip) {
  if (item.tone === "done") return "border-green-strong bg-card-done text-green-strong";
  if (item.tone === "now") return "border-ink bg-gold text-ink";
  if (item.tone === "boss") return "border-maroon bg-card-boss text-maroon";
  return "border-ink bg-paper text-ink";
}

/**
 * Resumo da Semana com ALTURA TRAVADA pelo grid (zero layout shift):
 * - Desktop: 7 colunas SEG–DOM (`h-[340px]`), até 5 blocos + `+N mais`.
 * - Mobile: seletor SEG–DOM + preview fixo (`h-[116px]`), até 2 blocos + `+N mais`.
 * Tocar em qualquer dia ou em "Expandir" abre o modal/sheet completo da agenda.
 */
export function WeekOverviewCard({
  view,
  mobile,
  onExpand,
  onAutoFill,
}: {
  view: HomeViewModel;
  mobile: boolean;
  onExpand: (date?: string) => void;
  onAutoFill: () => void;
}) {
  const { week } = view;
  const [selectedDay, setSelectedDay] = useState(() => view.today);
  const currentDay =
    week.overviewDays.find((d) => d.date === selectedDay) ??
    week.overviewDays.find((d) => d.isToday) ??
    week.overviewDays[0];

  const meterPct = Math.min(100, Math.max(0, week.percent));

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[15.5px] leading-tight font-extrabold">Resumo da Semana</h2>
          <p className="text-xs font-bold text-ink-muted">
            {week.rangeLabel} · {mobile ? "toque no dia" : "clique num dia para abrir a agenda"}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {!week.hasPlannedBlocks && view.blocks > 0 && (
            <Button variant="quiet" onClick={onAutoFill}>
              Encaixar fila
            </Button>
          )}
          <Button variant="gold" onClick={() => onExpand(mobile ? currentDay?.date : undefined)}>
            Expandir
          </Button>
        </div>
      </div>

      {mobile ? (
        <>
          <div className="mb-2 grid grid-cols-7 gap-1">
            {week.overviewDays.map((day) => {
              const active = day.date === currentDay?.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelectedDay(day.date)}
                  className={clsx(
                    "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[6px] border-2 border-ink px-0.5 py-1 text-center",
                    active
                      ? "bg-maroon text-paper-raised shadow-[0_2px_0_var(--color-ink)]"
                      : "bg-paper-raised text-ink",
                  )}
                >
                  <b className="text-[10px] leading-none font-extrabold">{day.label}</b>
                  <span className={clsx("text-[9px] leading-none font-bold", active ? "opacity-85" : "text-ink-muted")}>
                    {day.items.length} bl.
                  </span>
                  <span className="mt-0.5 h-1 w-4/5 overflow-hidden rounded-full bg-paper-sunken">
                    <i
                      className={clsx("block h-full", active ? "bg-gold" : "bg-teal")}
                      style={{ width: `${day.loadPercent}%` }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onExpand(currentDay?.date)}
            className="flex h-[116px] w-full flex-col gap-1.5 overflow-hidden rounded-[7px] border-2 border-ink bg-paper-raised p-2 text-left"
          >
            {!currentDay?.items.length ? (
              <span className="m-auto text-xs font-bold text-ink-muted">
                Dia livre · toque para encaixar um bloco
              </span>
            ) : (
              <>
                {(currentDay.items.length > 3 ? currentDay.items.slice(0, 2) : currentDay.items.slice(0, 3)).map(
                  (item) => (
                    <div
                      key={item.id}
                      className={clsx(
                        "flex flex-none items-center justify-between gap-2 rounded-[5px] border-[1.5px] px-2 py-1 text-xs font-extrabold",
                        chipClass(item),
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-1.5 truncate">
                        {item.tone === "planned" && (
                          <i
                            className="size-2 flex-none rounded-full border border-ink"
                            style={{ background: subjectBackground(item.subjectIndex) }}
                          />
                        )}
                        <span className="truncate">
                          {item.tone === "done" ? "✓ " : ""}
                          {item.title}
                        </span>
                      </span>
                      <small className="flex-none text-[10.5px] font-bold opacity-80">{item.sublabel}</small>
                    </div>
                  ),
                )}
                {currentDay.items.length > 3 && (
                  <span className="mt-auto rounded-[5px] border-[1.5px] border-dashed border-ink bg-paper-sunken py-0.5 text-center text-[11px] font-extrabold">
                    +{currentDay.items.length - 2} blocos neste dia · tocar para ver todos
                  </span>
                )}
              </>
            )}
          </button>
        </>
      ) : (
        /* Desktop: 7 colunas ocupando bem a altura da tela, mas travadas (zero layout shift!) */
        <div className="grid h-[356px] grid-cols-7 gap-1.5">
          {week.overviewDays.map((day) => {
            const MAX_ITEMS = 5;
            const visible = day.items.length > MAX_ITEMS ? day.items.slice(0, MAX_ITEMS - 1) : day.items;
            const hidden = day.items.length - visible.length;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => onExpand(day.date)}
                title={`Abrir agenda (${day.label})`}
                className={clsx(
                  "flex h-full flex-col gap-1.5 overflow-hidden rounded-[7px] border-2 border-ink px-1.5 py-2 text-center transition hover:bg-card-now/80",
                  day.isToday
                    ? "bg-card-now shadow-[inset_0_0_0_2px_var(--color-gold)]"
                    : "bg-paper-raised",
                )}
              >
                <div className="flex-none border-b-[1.5px] border-dashed border-rule pb-1.5">
                  <b className="block text-xs leading-tight font-extrabold">{day.label}</b>
                  <span className="block text-[10.5px] font-bold text-ink-muted">{day.totalLabel}</span>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-sunken">
                    <i
                      className={clsx("block h-full", day.isToday ? "bg-gold-strong" : "bg-teal")}
                      style={{ width: `${day.loadPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden">
                  {!day.items.length ? (
                    <span className="my-auto text-[11px] font-bold text-ink-muted opacity-65">livre</span>
                  ) : (
                    <>
                      {visible.map((item) => (
                        <div
                          key={item.id}
                          className={clsx(
                            "flex-none truncate rounded-[5px] border-[1.5px] px-1.5 py-1 text-[10.5px] leading-tight font-extrabold",
                            chipClass(item),
                          )}
                        >
                          <div className="truncate">
                            {item.tone === "done" ? "✓ " : ""}
                            {item.title}
                          </div>
                          <div className="truncate text-[9.5px] font-bold opacity-80">{item.sublabel}</div>
                        </div>
                      ))}
                      {hidden > 0 && (
                        <div className="flex-none rounded-[5px] border-[1.5px] border-dashed border-ink bg-paper-sunken py-1 text-[10.5px] font-extrabold">
                          +{hidden} mais
                        </div>
                      )}
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-auto pt-3">
        <div className="flex items-center gap-2.5 rounded-[6px] border-2 border-ink bg-paper-sunken px-3 py-2 text-xs font-extrabold">
          <span>
            {week.studied} / {week.target}
          </span>
          <span className="h-2.5 flex-1 overflow-hidden rounded-sm border-[1.5px] border-ink bg-paper-raised">
            <i className="block h-full border-r border-ink bg-teal" style={{ width: `${meterPct}%` }} />
          </span>
          <span className="inline-flex items-center gap-1">
            {week.percent}%
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="8" width="18" height="12" rx="2" fill="var(--color-gold)" />
              <path d="M3 12h18M10 12v3h4v-3" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}
