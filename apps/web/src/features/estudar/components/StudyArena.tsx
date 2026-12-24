import { GAME_STAGES, gameStageStore, useGameStage } from "@global/game/battleScene";
import { FlourishHeading, getGameStage, PixelWorldCanvas, RpgPointer, StageIcon, toRoman } from "@icle/ui";
import clsx from "clsx";
import type { Study } from "../hooks/useStudy";

/**
 * Palco compacto de seleção de Terreno/Fase antes de dar Play na sessão.
 * Exibe a prévia viva em Bayer 4x4 e os 4 quadrados coloridos de terreno.
 */
export function StudyArena({ study }: { study: Study }) {
  const stageId = useGameStage();
  const stage = getGameStage(stageId);
  const blockLabel = study.blockNumeral
    ? `Bloco ${toRoman(study.blockNumeral)} · ${study.subject?.name ?? ""}`
    : (study.subject?.name ?? "Estudo livre");

  return (
    <section
      aria-label="Prévia da fase de estudo"
      className="flex flex-none flex-col gap-2.5 rounded border-2 border-ink bg-paper-raised p-3 shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_22%,transparent)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FlourishHeading title="Fase da Sessão" as="h2" />
        <span className="rounded-chip border border-ink/40 bg-paper-sunken px-2 py-0.5 text-xs font-extrabold text-ink">
          {blockLabel}
        </span>
      </div>

      <div className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
        {/* Prévia viva Bayer 4x4 da fase escolhida */}
        <div className="relative h-[112px] overflow-hidden rounded-control border-2 border-ink bg-wall">
          <PixelWorldCanvas stageId={stageId} playing={false} skin={study.playerSkin} hat={study.playerHat} />
          <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex items-center justify-between gap-2 text-xs">
            <span className="rounded-sm bg-[#14100e]/82 px-2 py-0.5 font-extrabold text-[#faf2dc]">
              {stage.code} · {stage.name}
            </span>
            <span className="rounded-sm border border-[#2c221b] bg-[#eab949] px-2 py-0.5 font-extrabold text-[#2c221b]">
              +{study.preview} XP
            </span>
          </div>
        </div>

        {/* 4 quadrados coloridos de terreno */}
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Escolher terreno da fase">
          {GAME_STAGES.map((option) => {
            const selected = option.id === stageId;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => gameStageStore.set(option.id)}
                className="flex cursor-pointer flex-col items-center gap-1"
              >
                <div
                  className={clsx(
                    "relative flex aspect-square w-full items-center justify-center rounded-[10px] border-2 border-ink shadow-[inset_0_0_0_2px_rgba(255,255,255,0.22),0_2px_0_rgba(0,0,0,0.25)] transition-transform hover:-translate-y-0.5",
                    selected && "ring-2 ring-gold ring-offset-1 ring-offset-paper-raised",
                  )}
                  style={{ backgroundColor: option.tileBg }}
                >
                  <StageIcon stageId={option.id} className="size-8" />
                  {selected && <RpgPointer className="absolute top-1/2 -left-2 -translate-y-1/2" />}
                </div>
                <span className={clsx("text-[11px] leading-none font-extrabold", selected ? "text-ink underline" : "text-ink-muted")}>
                  {option.short}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
