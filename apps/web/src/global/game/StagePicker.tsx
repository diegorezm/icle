import { GAME_STAGES, gameStageStore, useGameStage } from "@global/game/battleScene";
import { RpgPointer, StageIcon } from "@icle/ui";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";

const PAGE_SIZE = 4;

/**
 * Seletor compacto de Fases/Terrenos em 1 linha fixa de 4 quadrados com paginação leve
 * quando há mais de 4 biomas (preserva a altura travada do Códice sem scroll duplo).
 */
export function StagePicker({
  playerLevel = 99,
  compact = false,
  showCatalogLink = false,
}: {
  playerLevel?: number;
  compact?: boolean;
  showCatalogLink?: boolean;
}) {
  const stageId = useGameStage();
  const totalPages = Math.max(1, Math.ceil(GAME_STAGES.length / PAGE_SIZE));
  const activeIdx = Math.max(
    0,
    GAME_STAGES.findIndex((s) => s.id === stageId),
  );
  const activePage = Math.floor(activeIdx / PAGE_SIZE);
  const [manual, setManual] = useState<{ forStage: string; page: number } | null>(null);

  const page = manual && manual.forStage === stageId ? manual.page : activePage;
  const safePage = Math.min(page, totalPages - 1);
  const visible = GAME_STAGES.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const prev = () => setManual({ forStage: stageId, page: (safePage - 1 + totalPages) % totalPages });
  const next = () => setManual({ forStage: stageId, page: (safePage + 1) % totalPages });

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        {totalPages > 1 && (
          <button
            type="button"
            onClick={prev}
            aria-label="Fases anteriores"
            title="Fases anteriores"
            className={clsx(
              "flex shrink-0 cursor-pointer items-center justify-center rounded-control border-2 border-ink bg-paper-raised font-extrabold text-ink transition hover:bg-card-now",
              compact ? "h-11 w-6 text-xs" : "h-12 w-7 text-sm",
            )}
          >
            ‹
          </button>
        )}

        <div
          className={clsx("grid min-w-0 flex-1 grid-cols-4", compact ? "gap-1.5" : "gap-2.5")}
          role="radiogroup"
          aria-label="Escolher terreno da fase"
        >
          {visible.map((option) => {
            const selected = option.id === stageId;
            const unlocked = playerLevel >= option.unlockLevel;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!unlocked}
                title={unlocked ? `${option.code} · ${option.name}` : `Libera no nível ${option.unlockLevel}`}
                onClick={() => unlocked && gameStageStore.set(option.id)}
                className={clsx(
                  "flex flex-col items-center gap-1",
                  unlocked ? "cursor-pointer" : "cursor-not-allowed opacity-65",
                )}
              >
                <div
                  className={clsx(
                    "relative flex aspect-square w-full items-center justify-center border-ink transition-transform",
                    compact
                      ? "rounded-[10px] border-2 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.22),0_2px_0_rgba(0,0,0,0.25)]"
                      : "rounded-[12px] border-[2.5px] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.22),0_3px_0_rgba(0,0,0,0.22)]",
                    unlocked && "hover:-translate-y-0.5",
                    !unlocked && "grayscale",
                    selected &&
                      (compact
                        ? "ring-2 ring-gold ring-offset-1 ring-offset-paper-raised"
                        : "ring-2 ring-gold ring-offset-2 ring-offset-paper"),
                  )}
                  style={{ backgroundColor: option.tileBg }}
                >
                  <StageIcon stageId={option.id} className={compact ? "size-7" : "size-9 sm:size-10"} />
                  {selected && <RpgPointer className="absolute top-1/2 -left-2.5 -translate-y-1/2" />}
                  {!unlocked && (
                    <span className="absolute right-0.5 bottom-0.5 rounded-sm bg-ink/90 px-1 py-0.5 text-[9px] leading-none font-extrabold text-paper-raised">
                      Nv.{option.unlockLevel}
                    </span>
                  )}
                </div>
                <span
                  className={clsx(
                    "max-w-full truncate leading-tight font-extrabold",
                    compact ? "text-[11px]" : "text-xs",
                    selected ? "text-ink underline decoration-2" : "text-ink-muted",
                  )}
                >
                  {option.short}
                </span>
              </button>
            );
          })}
        </div>

        {totalPages > 1 && (
          <button
            type="button"
            onClick={next}
            aria-label="Próximas fases"
            title="Próximas fases"
            className={clsx(
              "flex shrink-0 cursor-pointer items-center justify-center rounded-control border-2 border-ink bg-paper-raised font-extrabold text-ink transition hover:bg-card-now",
              compact ? "h-11 w-6 text-xs" : "h-12 w-7 text-sm",
            )}
          >
            ›
          </button>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-1 text-[11px] font-bold text-ink-muted">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: totalPages }, (_, idx) => (
              <span
                key={idx}
                className={clsx(
                  "inline-block h-1.5 rounded-full transition-all",
                  idx === safePage ? "w-4 bg-ink" : "w-1.5 bg-ink/30",
                )}
              />
            ))}
            <span className="ml-1 font-mono text-[10px]">
              {safePage + 1}/{totalPages}
            </span>
          </div>
          {showCatalogLink && (
            <Link to="/conquistas" className="text-[11px] font-extrabold text-teal-strong underline hover:text-ink">
              Ver todas ({GAME_STAGES.length})
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
