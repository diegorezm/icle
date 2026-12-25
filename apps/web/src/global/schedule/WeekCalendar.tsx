import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { clampDurationMinutes, formatStartMinute } from "@icle/domain";
import { useLayout } from "@global/hooks/useLayout";
import { Button, Icon, IconButton, subjectBackground } from "@icle/ui";
import clsx from "clsx";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScheduleBlockDialog } from "./ScheduleBlockDialog";
import {
  CALENDAR_HOURS,
  type CalendarBlockView,
  type ScheduleCalendarController,
  type TrayItem,
} from "./useScheduleCalendar";

const HOUR_ROW_PX = 82;

type DragPayload =
  | { source: "tray"; item: TrayItem }
  | { source: "block"; view: CalendarBlockView };

function blockSurfaceClass(view: CalendarBlockView) {
  if (view.done) return "border-green-strong bg-card-done text-green-strong";
  if (view.block.kind === "mock") return "border-maroon bg-card-boss text-maroon";
  if (view.isCurrentCycle) return "border-ink bg-gold text-ink";
  return "border-ink bg-paper-raised text-ink";
}

function TrayChip({
  item,
  picked,
  onPick,
}: {
  item: TrayItem;
  picked: boolean;
  onPick: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `tray:${item.key}`,
    data: { source: "tray", item } satisfies DragPayload,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onPick}
      {...listeners}
      {...attributes}
      className={clsx(
        "inline-flex min-h-9 flex-none touch-none items-center gap-1.5 rounded-control border-2 border-ink px-2.5 py-1 text-xs font-extrabold shadow-[0_2px_0_var(--color-ink)] transition select-none",
        picked ? "bg-gold text-ink" : "bg-paper-raised text-ink hover:bg-card-now",
        isDragging && "opacity-40",
      )}
    >
      <span
        className="size-2.5 flex-none rounded-full border border-ink"
        style={{ background: subjectBackground(item.subjectIndex) }}
      />
      <span>{item.shortLabel}</span>
      <span className="text-[11px] font-bold opacity-75">({item.durationMinutes}m)</span>
    </button>
  );
}

function DraggableEvent({
  view,
  onClick,
  onResize,
}: {
  view: CalendarBlockView;
  onClick: () => void;
  onResize: (minutes: number) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `block:${view.block.id}`,
    data: { source: "block", view } satisfies DragPayload,
    disabled: view.done,
  });

  const [resizingMin, setResizingMin] = useState<number | null>(null);
  const startYRef = useRef(0);
  const baseMinRef = useRef(view.block.durationMinutes);

  const onResizeDown = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (view.done) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    startYRef.current = e.clientY;
    baseMinRef.current = view.block.durationMinutes;
    setResizingMin(view.block.durationMinutes);
  };
  const onResizeMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (resizingMin === null) return;
    e.stopPropagation();
    const deltaSlots = Math.round((e.clientY - startYRef.current) / 14);
    const next = clampDurationMinutes(baseMinRef.current + deltaSlots * 15);
    setResizingMin((prev) => (prev === next ? prev : next));
  };
  const onResizeUp = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (resizingMin === null) return;
    e.stopPropagation();
    const finalMin = resizingMin;
    setResizingMin(null);
    if (finalMin !== view.block.durationMinutes) onResize(finalMin);
  };
  const onResizeCancel = () => {
    setResizingMin(null);
  };

  const displayDur = resizingMin ?? (view.done && view.actualMinutes !== undefined ? view.actualMinutes : view.block.durationMinutes);
  const cardHeight = Math.max(72, Math.round((displayDur / 60) * 76));
  const hasSubjectAccent = !view.done && view.block.kind === "cycle";

  return (
    <div
      ref={setNodeRef}
      {...(!view.done ? listeners : {})}
      {...(!view.done ? attributes : {})}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      title={view.done ? `${view.label} (concluído)` : `${view.label} · arraste para mover ou clique para editar`}
      style={{
        minHeight: `${cardHeight}px`,
        ...(hasSubjectAccent ? { borderLeftColor: subjectBackground(view.subjectIndex) } : {}),
      }}
      className={clsx(
        "group/card relative flex cursor-pointer flex-col justify-between gap-1 rounded-[8px] border-2 px-2.5 py-2 text-left leading-snug shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_25%,transparent)] transition hover:-translate-y-px select-none",
        hasSubjectAccent && "border-l-[5px]",
        !view.done && "touch-none",
        blockSurfaceClass(view),
        isDragging && "opacity-35",
      )}
    >
      <div className="min-w-0 space-y-0.5">
        <strong className="line-clamp-2 block text-[12.5px] leading-tight font-extrabold sm:text-[13px]">
          {view.done ? "✓ " : ""}
          {view.label}
        </strong>
        {view.topicLabel && (
          <span className="block truncate text-[11px] font-semibold opacity-80">{view.topicLabel}</span>
        )}
      </div>

      <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold opacity-85">
        <span className="tabular-nums">{view.timeLabel}</span>
        <span className="rounded-sm bg-ink/10 px-1.5 py-0.5 text-[10.5px] leading-none tabular-nums">
          {displayDur}m
        </span>
      </div>

      {!view.done && (
        <span
          aria-label="Arrastar para ajustar duração"
          onPointerDown={onResizeDown}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeUp}
          onPointerCancel={onResizeCancel}
          onClick={(e) => e.stopPropagation()}
          className="mx-auto mt-0.5 block h-1.5 w-10 cursor-ns-resize rounded-full bg-ink/20 opacity-60 transition group-hover/card:opacity-100 hover:bg-ink/50"
        />
      )}
    </div>
  );
}

const EMPTY_BLOCKS: CalendarBlockView[] = [];

const DropCell = memo(function DropCell({
  date,
  hour,
  isToday,
  blocks,
  onEmptyClick,
  onBlockClick,
  onResize,
}: {
  date: string;
  hour: number;
  isToday: boolean;
  blocks: CalendarBlockView[];
  onEmptyClick: (date: string, hour: number) => void;
  onBlockClick: (id: string) => void;
  onResize: (id: string, minutes: number) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot:${date}:${hour}`,
    data: { date, startMinute: hour * 60 },
  });
  return (
    <div
      ref={setNodeRef}
      onClick={() => {
        if (!blocks.length) onEmptyClick(date, hour);
      }}
      className={clsx(
        "group relative flex min-h-[82px] flex-col gap-1.5 border-r border-b border-dashed border-rule p-1.5 transition",
        isToday && "bg-gold/10",
        isOver && "bg-gold/30 ring-2 ring-ink ring-inset",
        !blocks.length && "cursor-pointer hover:bg-card-now/70",
      )}
    >
      {blocks.map((view) => (
        <DraggableEvent
          key={view.block.id}
          view={view}
          onClick={() => onBlockClick(view.block.id)}
          onResize={(mins) => onResize(view.block.id, mins)}
        />
      ))}
      {!blocks.length && (
        <span className="pointer-events-none m-auto hidden text-[10px] font-extrabold text-ink-muted group-hover:block">
          + Encaixar
        </span>
      )}
    </div>
  );
});

/**
 * Agenda semanal estilo Google Calendar compartilhada entre o Modal da Home e `/semana`.
 * Suporta arrastar e soltar (mouse, touch e teclado), redimensionamento de duração,
 * clique rápido, auto-encaixe, cópia da semana anterior e desfazer (Ctrl+Z).
 */
export function WeekCalendar({
  cal,
  onStartStudy,
  fillHeight = false,
}: {
  cal: ScheduleCalendarController;
  onStartStudy?: () => void;
  fillHeight?: boolean;
}) {
  const { mobile } = useLayout();
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const gridScrollRef = useRef<HTMLDivElement>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const model = cal.model;
  const initialScrollHour = model?.initialScrollHour ?? 8;

  const blocksBySlot = useMemo(() => {
    const map = new Map<string, CalendarBlockView[]>();
    if (!model) return map;
    for (const day of model.days) {
      for (const b of day.blocks) {
        const key = `${day.date}:${Math.floor(b.block.startMinute / 60)}`;
        const list = map.get(key);
        if (list) list.push(b);
        else map.set(key, [b]);
      }
    }
    return map;
  }, [model]);

  const handleEmptySlot = useCallback(
    (date: string, hour: number) => {
      if (cal.activeTray) cal.placeTrayItem(cal.activeTray, date, hour * 60);
    },
    [cal],
  );

  // Rola automaticamente para o primeiro bloco da semana (ou hora atual) ao abrir/trocar semana.
  useEffect(() => {
    const el = gridScrollRef.current;
    if (!el) return;
    const rowIndex = Math.max(0, initialScrollHour - CALENDAR_HOURS[0]);
    el.scrollTop = rowIndex * HOUR_ROW_PX;
  }, [initialScrollHour, cal.weekStart, mobile]);

  if (!model) return null;

  const handleDragStart = (event: DragStartEvent) => {
    setDragging((event.active.data.current as DragPayload | undefined) ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const payload = dragging;
    setDragging(null);
    const drop = event.over?.data.current as { date: string; startMinute: number } | undefined;
    if (!payload || !drop) return;
    if (payload.source === "tray") {
      cal.placeTrayItem(payload.item, drop.date, drop.startMinute);
    } else {
      cal.moveBlock(payload.view.block.id, drop.date, drop.startMinute);
    }
  };

  const selectedDayView =
    model.days.find((d) => d.date === cal.selectedDay) ??
    model.days.find((d) => d.isToday) ??
    model.days[0];

  return (
    <div className={clsx("flex flex-col gap-2.5", fillHeight && !mobile && "h-full min-h-0")}>
      {/* Barra de controles e QoL */}
      <div className="flex flex-none flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <IconButton icon="back" label="Semana anterior" onClick={cal.previousWeek} />
          <Button variant="quiet" className="min-h-9 px-2.5 py-1 text-xs" onClick={cal.goToday}>
            Hoje
          </Button>
          <IconButton icon="back" className="rotate-180" label="Próxima semana" onClick={cal.nextWeek} />
          <span className="ml-1 text-sm font-extrabold">
            {model.rangeLabel}{" "}
            <span className="font-bold text-ink-muted">· {model.totalPlannedLabel}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="quiet" className="min-h-9 px-2.5 py-1 text-xs" onClick={cal.autoFill}>
            Encaixar fila
          </Button>
          <Button variant="quiet" className="min-h-9 px-2.5 py-1 text-xs" onClick={cal.copyPreviousWeek}>
            Copiar sem. anterior
          </Button>
          {model.pastPendingCount > 0 && (
            <Button variant="quiet" className="min-h-9 px-2.5 py-1 text-xs" onClick={cal.clearPastPending}>
              Limpar passados ({model.pastPendingCount})
            </Button>
          )}
          {cal.canUndo && (
            <Button variant="gold" className="min-h-9 px-2.5 py-1 text-xs" onClick={cal.undo}>
              Desfazer
            </Button>
          )}
        </div>
      </div>

      {cal.toast && (
        <div className="flex items-center justify-between rounded-control border-2 border-ink bg-card-now px-3 py-1.5 text-xs font-bold">
          <span>{cal.toast}</span>
          {cal.canUndo && (
            <button type="button" onClick={cal.undo} className="font-extrabold text-teal-strong underline">
              Desfazer
            </button>
          )}
        </div>
      )}

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        {/* Bandeja da fila do ciclo (arrastável ou clique rápido) */}
        <div className="flex flex-none items-center gap-1.5 overflow-x-auto rounded-control border-2 border-ink bg-paper-sunken p-2">
          <span className="flex-none text-[11px] font-extrabold text-ink-muted">
            Fila (arraste ou toque):
          </span>
          {model.trayItems.map((item) => (
            <TrayChip
              key={item.key}
              item={item}
              picked={cal.activeTray?.key === item.key}
              onPick={() => cal.pickTray(item.key)}
            />
          ))}
        </div>

        {mobile ? (
          <div className="flex flex-col gap-2">
            {/* Seletor de dias mobile */}
            <div className="grid grid-cols-7 gap-1">
              {model.days.map((day) => {
                const active = day.date === selectedDayView.date;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => cal.setSelectedDay(day.date)}
                    className={clsx(
                      "flex min-h-11 flex-col items-center justify-center rounded-control border-2 border-ink px-1 py-1 text-center",
                      active ? "bg-maroon text-paper-raised shadow-[0_2px_0_var(--color-ink)]" : "bg-paper-raised text-ink",
                    )}
                  >
                    <b className="text-[10px] leading-none font-extrabold">{day.label}</b>
                    <span className={clsx("mt-0.5 text-[9.5px] font-bold", active ? "opacity-85" : "text-ink-muted")}>
                      {day.blocks.length} bl.
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Faixa "Feito" mobile (sessões concluídas fora de um bloco agendado) */}
            {selectedDayView.unlinkedSessions.length > 0 && (
              <div className="rounded-control border-2 border-green-strong bg-card-done px-2.5 py-1.5">
                <div className="mb-1 text-[10.5px] font-extrabold text-green-strong">
                  Estudado fora de horário fixo
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedDayView.unlinkedSessions.map((s) => (
                    <span
                      key={s.id}
                      title={s.label}
                      className="rounded-chip border border-green-strong bg-paper-raised px-1.5 py-0.5 text-[10.5px] font-extrabold text-green-strong"
                    >
                      ✓ {s.shortLabel} · {s.minutes}m
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Grade horária do dia selecionado no mobile */}
            <div ref={gridScrollRef} className="max-h-[46dvh] overflow-y-auto rounded-control border-2 border-ink bg-paper-raised">
              {CALENDAR_HOURS.map((hour) => {
                const blocks = selectedDayView.blocks.filter(
                  (b) => Math.floor(b.block.startMinute / 60) === hour,
                );
                return (
                  <div
                    key={hour}
                    className="grid grid-cols-[44px_minmax(0,1fr)] border-b border-dashed border-rule last:border-b-0"
                  >
                    <div className="grid place-items-center border-r-2 border-ink bg-paper text-[11px] font-extrabold text-ink-muted">
                      {formatStartMinute(hour * 60)}
                    </div>
                    <DropCell
                      date={selectedDayView.date}
                      hour={hour}
                      isToday={selectedDayView.isToday}
                      blocks={blocks}
                      onEmptyClick={() =>
                        cal.activeTray && cal.placeTrayItem(cal.activeTray, selectedDayView.date, hour * 60)
                      }
                      onBlockClick={cal.openBlock}
                      onResize={cal.resizeBlock}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Grade 7 dias × horários no desktop */
          <div
            ref={gridScrollRef}
            className={clsx(
              "overflow-auto overscroll-contain rounded-control border-2 border-ink bg-paper-raised",
              fillHeight ? "min-h-0 flex-1" : "max-h-[56dvh]",
            )}
          >
            <div className="grid min-w-[660px] grid-cols-[46px_repeat(7,minmax(0,1fr))]">
              <div className="sticky top-0 z-10 border-r-2 border-b-2 border-ink bg-paper-sunken p-1.5 text-center text-[11px] font-extrabold text-ink-muted">
                Hora
              </div>
              {model.days.map((day) => (
                <div
                  key={day.date}
                  className={clsx(
                    "sticky top-0 z-10 border-r border-b-2 border-ink p-1.5 text-center text-xs font-extrabold last:border-r-0",
                    day.isToday ? "bg-gold text-ink" : "bg-paper-sunken text-ink",
                  )}
                >
                  <div>{day.label}</div>
                  <div className="text-[10.5px] font-bold opacity-80">
                    {day.dayNum} · {day.totalLabel}
                  </div>
                </div>
              ))}

              {/* Faixa "Feito" estilo all-day para sessões registradas sem horário fixo */}
              {model.hasUnlinkedSessions && (
                <div className="contents">
                  <div className="grid place-items-center border-r-2 border-b-2 border-ink bg-card-done px-1 py-1.5 text-center text-[10px] font-extrabold text-green-strong">
                    Feito
                  </div>
                  {model.days.map((day) => (
                    <div
                      key={`unlinked-${day.date}`}
                      className={clsx(
                        "flex flex-col gap-1 border-r border-b-2 border-ink/40 bg-card-done/35 p-1 last:border-r-0",
                        day.isToday && "bg-gold/10",
                      )}
                    >
                      {day.unlinkedSessions.map((s) => (
                        <div
                          key={s.id}
                          title={`${s.label} · ${s.minutes} min`}
                          className="truncate rounded-[4px] border border-green-strong bg-card-done px-1.5 py-0.5 text-[10px] font-extrabold text-green-strong"
                        >
                          ✓ {s.shortLabel} · {s.minutes}m
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {CALENDAR_HOURS.map((hour) => (
                <div key={hour} className="contents">
                  <div className="grid min-h-[82px] place-items-center border-r-2 border-b border-dashed border-ink/30 bg-paper text-xs font-extrabold text-ink-muted">
                    {String(hour).padStart(2, "0")}h
                  </div>
                  {model.days.map((day) => {
                    const blocks = blocksBySlot.get(`${day.date}:${hour}`) ?? EMPTY_BLOCKS;
                    return (
                      <DropCell
                        key={`${day.date}-${hour}`}
                        date={day.date}
                        hour={hour}
                        isToday={day.isToday}
                        blocks={blocks}
                        onEmptyClick={handleEmptySlot}
                        onBlockClick={cal.openBlock}
                        onResize={cal.resizeBlock}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        <DragOverlay>
          {dragging && (
            <div className="rounded-control border-2 border-ink bg-gold px-3 py-1.5 text-xs font-extrabold text-ink shadow-[4px_4px_0_var(--color-ink)]">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="glass" className="size-3.5" />
                {dragging.source === "tray" ? dragging.item.label : dragging.view.label}
              </span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {cal.editingBlock && (
        <ScheduleBlockDialog
          key={cal.editingBlock.block.id}
          view={cal.editingBlock}
          cal={cal}
          onStartComplete={onStartStudy}
        />
      )}
    </div>
  );
}
