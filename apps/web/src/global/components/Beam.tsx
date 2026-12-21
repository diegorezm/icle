import { elapsedMs, formatClock } from "@icle/domain";
import { BottomSheet, CountUp, Icon, Portrait } from "@icle/ui";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import type { PlayerView } from "../hooks/usePlayer";
import { useNow, useTimerState } from "../timer/timerStore";
import { formatDuration, formatNumber } from "../utils/format";

/** Brasão da Guilda + wordmark Icle na viga superior. */
function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="inline-flex min-h-11 items-center gap-2 pr-1 text-paper-raised no-underline">
      <svg className={compact ? "size-6 flex-none" : "size-7 flex-none"} viewBox="0 0 256 256" aria-hidden="true">
        <path
          fill="var(--color-teal)"
          stroke="var(--color-ink)"
          strokeWidth="12"
          d="M128 19C165.7 19 203.5 28 224 40c4 2.5 6 6 6 11v75c0 56-43.9 92-102 111C69.9 218 26 182 26 126V51c0-5 2-8.5 6-11C52.5 28 90.3 19 128 19Z"
        />
        <circle cx="128" cy="138" r="44" fill="#F5C6CE" stroke="var(--color-ink)" strokeWidth="10" />
        <circle cx="106" cy="134" r="8" fill="var(--color-ink)" />
        <circle cx="150" cy="134" r="8" fill="var(--color-ink)" />
        <path
          d="M128 45Q134 57 146 63Q134 69 128 81Q122 69 110 63Q122 57 128 45Z"
          fill="var(--color-gold)"
        />
      </svg>
      {!compact && <span className="font-title text-[28px] leading-none">Icle</span>}
    </Link>
  );
}

/** Relógio vivo do cronômetro na viga (aparece sempre que há sessão em andamento ou pausada). */
function LiveTimerPill({ compact = false }: { compact?: boolean }) {
  const timer = useTimerState();
  const now = useNow(Boolean(timer?.runningSince));
  if (!timer) return null;
  const clock = formatClock(elapsedMs(timer, now));
  const running = Boolean(timer.runningSince);

  return (
    <Link
      to="/estudar"
      className={clsx(
        "inline-flex min-h-9 items-center gap-1.5 rounded-control border-2 border-ink px-2.5 py-1 text-xs font-extrabold no-underline shadow-[0_2px_0_var(--color-wood-dark)] transition hover:brightness-105",
        running ? "bg-rose-strong text-paper-raised" : "bg-paper-raised text-ink",
      )}
      aria-label={`Voltar para o estudo em andamento (${clock})`}
    >
      <Icon name="sword" className="size-3.5" />
      <span className="tabular-nums">{clock}</span>
      {!compact && timer.subjectName && (
        <span className="hidden max-w-[120px] truncate opacity-90 xl:inline">· {timer.subjectName}</span>
      )}
    </Link>
  );
}

/** Seletor de campanha em popover (desktop) ou folha (celular). */
function CampaignSwitcher({ view, mobile }: { view: PlayerView; mobile?: boolean }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || mobile) return;
    const onDown = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, mobile]);

  if (!view.exam) return null;

  const list = (
    <div className="flex flex-col gap-1.5">
      {view.exams.map((exam) => {
        const active = exam.id === view.exam?.id;
        return (
          <button
            key={exam.id}
            type="button"
            aria-current={active || undefined}
            onClick={() => {
              view.selectExam(exam.id);
              setOpen(false);
            }}
            className={clsx(
              "flex min-h-11 w-full items-center justify-between gap-2 rounded-control border-2 px-2.5 py-1.5 text-left text-xs font-extrabold transition",
              active
                ? "border-ink bg-maroon text-paper-raised"
                : "border-transparent bg-paper text-ink hover:border-ink hover:bg-card-now",
            )}
          >
            <span className="min-w-0">
              <span className="block truncate text-[13px]">{exam.name}</span>
              {exam.role && (
                <span className={clsx("block truncate text-[11px] font-medium", active ? "opacity-85" : "text-ink-muted")}>
                  {exam.role}
                </span>
              )}
            </span>
            {active && <Icon name="check" className="size-4 flex-none" />}
          </button>
        );
      })}
      <Link
        to="/comecar"
        onClick={() => setOpen(false)}
        className="mt-1 flex min-h-10 items-center justify-center gap-1.5 rounded-control border-2 border-dashed border-ink bg-paper-raised px-2.5 py-1 text-xs font-extrabold text-teal-strong no-underline hover:bg-card-now"
      >
        <Icon name="plus" className="size-3.5" />
        Nova campanha
      </Link>
    </div>
  );

  return (
    <div ref={boxRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup={mobile ? "dialog" : "menu"}
        className={clsx(
          "inline-flex min-h-9 items-center gap-1.5 rounded-control border-2 border-ink bg-paper-raised px-2.5 py-1 text-xs font-extrabold text-ink shadow-[0_2px_0_var(--color-wood-dark)] transition hover:bg-card-now",
          mobile ? "max-w-[175px]" : "max-w-[260px]",
        )}
      >
        <Icon name="scroll" className="size-3.5 flex-none text-maroon" />
        <span className="truncate">{view.exam.name}</span>
        <span className="flex-none text-ink-muted">· {view.examCoverage}%</span>
        <Icon name="caret" className={clsx("size-3.5 flex-none transition-transform", open && "rotate-180")} />
      </button>

      {!mobile && open && (
        <div
          role="menu"
          className="absolute top-full left-0 z-50 mt-2 w-72 rounded border-2 border-ink bg-paper-raised p-2.5 shadow-[var(--shadow-sheet)]"
        >
          <div className="mb-2 flex items-center justify-between border-b border-dashed border-rule pb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            <span>Campanha ativa</span>
            <Link to="/materias" onClick={() => setOpen(false)} className="text-teal-strong no-underline hover:underline">
              Editar
            </Link>
          </div>
          {list}
        </div>
      )}

      {mobile && (
        <BottomSheet open={open} onOpenChange={setOpen} title="Campanhas" description="Escolha a campanha ativa.">
          {list}
        </BottomSheet>
      )}
    </div>
  );
}

/**
 * Viga da Guilda (desktop): HUD global enxuto acima do Códice.
 * Logo + Seletor de Campanha à esquerda; Cronômetro vivo + Semana + Revisões + Jogador à direita.
 */
export function DesktopBeam({ view, onOpenProfile }: { view: PlayerView; onOpenProfile: () => void }) {
  return (
    <header className="sticky top-0 z-30 border-b-[3px] border-wood-dark bg-wood shadow-[0_4px_0_color-mix(in_srgb,var(--color-ink)_25%,transparent)]">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-5 py-1.5">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo />
          <CampaignSwitcher view={view} />
        </div>

        <div className="flex flex-none items-center gap-2">
          <LiveTimerPill />

          {view.week && (
            <Link
              to="/semana"
              className="hidden min-h-9 items-center gap-1.5 rounded-control border-2 border-ink bg-wood-dark px-2.5 py-1 text-xs font-extrabold text-paper-raised no-underline transition hover:brightness-110 lg:inline-flex"
              title="Meta da semana"
            >
              <Icon name="glass" className="size-3.5 text-gold" />
              <span>
                <CountUp value={view.week.minutes} format={formatDuration} />
                {view.week.targetMinutes > 0 && (
                  <span className="opacity-80"> / {formatDuration(view.week.targetMinutes)}</span>
                )}
              </span>
            </Link>
          )}

          {view.dueReviews > 0 && (
            <Link
              to="/revisoes"
              className="hidden min-h-9 items-center gap-1.5 rounded-control border-2 border-ink bg-rose-strong px-2.5 py-1 text-xs font-extrabold text-paper-raised no-underline shadow-[0_2px_0_var(--color-wood-dark)] transition hover:brightness-105 md:inline-flex"
              title="Revisões pendentes hoje"
            >
              <Icon name="scroll" className="size-3.5" />
              <span>
                {view.dueReviews} {view.dueReviews === 1 ? "rev." : "revs."}
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Abrir sua ficha do aventureiro"
            className="inline-flex min-h-9 items-center gap-2 rounded-control border-2 border-ink bg-gold px-2.5 py-0.5 text-xs font-extrabold text-ink shadow-[0_2px_0_var(--color-wood-dark)] transition hover:brightness-105"
          >
            <Portrait size="sm" skin={view.player.skin} hat={view.player.hat} alt="" className="!size-6" />
            <span>
              Nv. {view.player.level} · <CountUp value={view.player.xp} format={formatNumber} /> XP
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

/** Viga do celular: Brasão + Campanha + Cronômetro vivo (se houver) + Retrato/Nível. */
export function MobileBeam({ view, onOpenProfile }: { view: PlayerView; onOpenProfile: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b-[3px] border-wood-dark bg-wood px-2.5 py-1.5 pt-[max(0.45rem,env(safe-area-inset-top))]">
      <div className="flex min-w-0 items-center gap-1.5">
        <BrandLogo compact />
        <CampaignSwitcher view={view} mobile />
      </div>

      <div className="flex flex-none items-center gap-1.5">
        <LiveTimerPill compact />
        <button
          type="button"
          onClick={onOpenProfile}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-control border-2 border-ink bg-gold pl-1 pr-2 py-0.5 text-xs font-extrabold text-ink shadow-[0_2px_0_var(--color-wood-dark)]"
          aria-label="Abrir sua ficha"
        >
          <Portrait size="sm" skin={view.player.skin} hat={view.player.hat} alt="" className="!size-7" />
          <span>Nv.{view.player.level}</span>
        </button>
      </div>
    </header>
  );
}
