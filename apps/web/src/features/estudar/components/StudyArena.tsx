import { useGameStage } from "@global/game/battleScene";
import { StagePicker } from "@global/game/StagePicker";
import { FlourishHeading, getGameStage, PixelWorldCanvas, toRoman } from "@icle/ui";
import type { Study } from "../hooks/useStudy";

/**
 * Palco compacto de seleção de Terreno/Fase antes de dar Play na sessão.
 * Exibe a prévia viva em pixel art e o seletor paginado de terrenos.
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

      <div className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_272px]">
        {/* Prévia viva pixel art da fase escolhida */}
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

        {/* Seletor paginado de terrenos (suporta N biomas sem estourar altura) */}
        <StagePicker compact />
      </div>
    </section>
  );
}
