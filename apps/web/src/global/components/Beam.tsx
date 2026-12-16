import { BottomSheet, CountUp, Icon, navItemClass, Portrait, Resource } from "@icle/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import type { PlayerView } from "../hooks/usePlayer";
import { formatDuration, formatNumber } from "../utils/format";
import { isActive, NAV } from "./navEntries";

/** Brasão da Guilda + wordmark Icle na viga superior. */
function BrandLogo() {
  return (
    <Link to="/" className="inline-flex min-h-11 items-center gap-2 pr-1 text-paper-raised">
      <svg className="size-7 flex-none" viewBox="0 0 256 256" aria-hidden="true">
        <path
          fill="var(--color-teal)"
          d="M128 19C165.7 19 203.5 28 224 40c4 2.5 6 6 6 11v75c0 56-43.9 92-102 111C69.9 218 26 182 26 126V51c0-5 2-8.5 6-11C52.5 28 90.3 19 128 19Z"
        />
        <circle cx="128" cy="138" r="44" fill="#F5C6CE" />
        <circle cx="106" cy="134" r="8" fill="var(--color-ink)" />
        <circle cx="150" cy="134" r="8" fill="var(--color-ink)" />
        <path
          d="M128 45Q134 57 146 63Q134 69 128 81Q122 69 110 63Q122 57 128 45Z"
          fill="var(--color-gold)"
        />
      </svg>
      <span className="font-title text-[28px] leading-none">Icle</span>
    </Link>
  );
}

/**
 * Viga enxuta do desktop (layout 5A): logo, navegação horizontal, menu "Mais",
 * campanha ativa e ficha do jogador.
 */
export function DesktopBeam({
  view,
  onOpenProfile,
}: {
  view: PlayerView;
  onOpenProfile: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [moreOpen, setMoreOpen] = useState(false);

  const visible = NAV.filter((entry) => !entry.requiresMockExams || view.usesMockExams);
  const primary = visible.filter((entry) => entry.primary);
  const secondary = visible.filter((entry) => !entry.primary);
  const secondaryActive =
    secondary.some((entry) => isActive(pathname, entry.to)) || isActive(pathname, "/conta");

  return (
    <>
      <header className="sticky top-0 z-30 border-b-[3px] border-wood-dark bg-wood shadow-[0_4px_0_color-mix(in_srgb,var(--color-ink)_25%,transparent)]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-5 py-1.5">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo />
            <nav aria-label="Páginas" className="flex flex-wrap items-center gap-1">
              {primary.map((entry) => {
                const active = isActive(pathname, entry.to);
                const count = entry.to === "/revisoes" && view.dueReviews > 0 ? view.dueReviews : 0;
                return (
                  <Link
                    key={entry.to}
                    to={entry.to}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "inline-flex min-h-9 items-center gap-1.5 rounded-control border-2 px-2.5 py-1 text-[13.5px] font-extrabold transition",
                      active
                        ? "border-ink bg-paper text-ink shadow-[0_2px_0_var(--color-wood-dark)]"
                        : "border-transparent text-paper-raised/90 hover:bg-paper-raised/15 hover:text-paper-raised",
                    )}
                  >
                    <span>{entry.label}</span>
                    {count > 0 && (
                      <span className="rounded-sm bg-rose-strong px-1.5 text-[11px] font-extrabold text-paper-raised">
                        {count}
                      </span>
                    )}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-expanded={moreOpen}
                aria-haspopup="dialog"
                className={clsx(
                  "inline-flex min-h-9 items-center gap-1 rounded-control border-2 px-2.5 py-1 text-[13.5px] font-extrabold transition",
                  secondaryActive
                    ? "border-ink bg-paper text-ink shadow-[0_2px_0_var(--color-wood-dark)]"
                    : "border-transparent text-paper-raised/90 hover:bg-paper-raised/15 hover:text-paper-raised",
                )}
              >
                <span>Mais</span>
                <Icon name="caret" className="size-3.5" />
              </button>
            </nav>
          </div>

          <div className="flex flex-none items-center gap-2">
            {view.exam && (
              <button
                type="button"
                onClick={onOpenProfile}
                className="hidden min-h-9 max-w-[200px] items-center gap-1.5 rounded-control border-2 border-ink bg-paper px-2.5 py-1 text-xs font-extrabold text-ink shadow-[0_2px_0_var(--color-wood-dark)] transition hover:bg-paper-raised xl:inline-flex"
              >
                <span className="truncate">{view.exam.name}</span>
                <span className="flex-none text-ink-muted">· {view.examCoverage}%</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Abrir sua ficha e campanhas"
              className="inline-flex min-h-9 items-center gap-2 rounded-control border-2 border-ink bg-gold px-2.5 py-0.5 text-xs font-extrabold text-ink shadow-[0_2px_0_var(--color-wood-dark)] transition hover:brightness-105"
            >
              <Portrait size="sm" skin={view.player.skin} hat={view.player.hat} alt="" className="!size-6" />
              <span>
                <CountUp value={view.player.xp} format={formatNumber} /> XP · Nv. {view.player.level}
              </span>
            </button>
          </div>
        </div>
      </header>

      <BottomSheet open={moreOpen} onOpenChange={setMoreOpen} title="Mais telas">
        <div className="grid grid-cols-2 gap-2">
          {[...secondary, { to: "/conta" as const, label: "Conta", icon: "exit" as const }].map((entry) => (
            <Link
              key={entry.to}
              to={entry.to}
              onClick={() => setMoreOpen(false)}
              className={navItemClass(isActive(pathname, entry.to))}
            >
              <Icon name={entry.icon} />
              {entry.label}
            </Link>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}

/** Viga do celular: três recursos e o retrato (44×44), que abre a ficha. */
export function MobileBeam({ view, onOpenProfile }: { view: PlayerView; onOpenProfile: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex items-center gap-1.5 border-b-[3px] border-wood-dark bg-wood px-2.5 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <Resource compact icon="coin" value={<CountUp value={view.player.xp} format={formatNumber} />} unit="XP" />
      <Resource compact icon="glass" value={<CountUp value={view.week?.minutes ?? 0} format={formatDuration} />} unit="sem." />
      <Resource compact icon="scroll" value={view.dueReviews} unit="rev." />
      <button
        type="button"
        onClick={onOpenProfile}
        className="ml-auto grid min-h-11 min-w-11 place-items-center"
        aria-label="Abrir sua ficha"
      >
        <Portrait size="sm" skin={view.player.skin} hat={view.player.hat} alt="" />
      </button>
    </header>
  );
}
