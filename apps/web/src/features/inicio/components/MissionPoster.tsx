import { Button } from "@icle/ui";
import type { RoadCard } from "../hooks/useHome";

/**
 * Cartaz de Missão Atual pregado com pino dourado (layout 5A).
 * Atualiza ao tocar em qualquer bloco da Estrada do Reino.
 */
export function MissionPoster({
  card,
  usesMockExams,
  canOpenPomolotl,
  onStart,
  onSkip,
  onOpenMockExams,
  onOpenPomolotl,
}: {
  card: RoadCard;
  usesMockExams: boolean;
  canOpenPomolotl: boolean;
  onStart: (cycleItemId: string) => void;
  onSkip: (cycleItemId: string) => void;
  onOpenMockExams: () => void;
  onOpenPomolotl: (card: RoadCard) => void;
}) {
  const kicker =
    card.state === "now"
      ? "MISSÃO ATUAL DA ESTRADA"
      : card.state === "done"
        ? "BLOCO CONCLUÍDO NESTA VOLTA"
        : card.state === "boss"
          ? "CHEFE DA VOLTA"
          : "PRÓXIMO BLOCO NA FILA";

  return (
    <div className="relative rounded-lg border-2 border-ink bg-card-now px-3 pt-3.5 pb-3 shadow-[inset_0_0_0_2px_var(--color-gold),2px_3px_0_color-mix(in_srgb,var(--color-ink)_20%,transparent)]">
      <span
        aria-hidden="true"
        className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full border-2 border-ink bg-gold shadow-[0_2px_0_color-mix(in_srgb,var(--color-ink)_35%,transparent)]"
      />

      <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-ink-muted">
        <span>{kicker}</span>
        {card.minutes ? <span>{card.minutes} min</span> : null}
      </div>

      <h2 className="mt-1 text-base leading-snug font-extrabold text-ink">
        {card.state === "boss" ? card.subject : `Bloco ${card.numeral} · ${card.subject}`}
      </h2>
      {card.topic && <p className="mt-0.5 text-xs font-bold text-ink-muted">{card.topic}</p>}

      <div className="mt-2 flex flex-wrap gap-1.5">
        {card.xp ? (
          <span className="rounded-chip border-[1.5px] border-ink bg-gold/45 px-2 py-0.5 text-[11px] font-extrabold">
            +{card.xp} XP
          </span>
        ) : null}
        {usesMockExams && card.state === "now" && (
          <span className="rounded-chip border-[1.5px] border-ink bg-paper px-2 py-0.5 text-[11px] font-extrabold">
            -1 escudo do Chefe
          </span>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {card.state === "now" && card.cycleItemId && (
          <>
            <Button className="flex-1" onClick={() => onStart(card.cycleItemId!)}>
              Partir agora
            </Button>
            {canOpenPomolotl && card.subjectId && (
              <Button variant="quiet" onClick={() => onOpenPomolotl(card)}>
                Pomolotl
              </Button>
            )}
          </>
        )}
        {card.state === "next" && card.cycleItemId && (
          <Button className="flex-1" onClick={() => onSkip(card.cycleItemId!)}>
            Pular para cá
          </Button>
        )}
        {card.state === "done" && card.cycleItemId && (
          <Button variant="quiet" className="flex-1" onClick={() => onStart(card.cycleItemId!)}>
            Estudar novamente
          </Button>
        )}
        {card.state === "boss" && (
          <Button className="flex-1" onClick={onOpenMockExams}>
            Abrir simulados
          </Button>
        )}
      </div>
    </div>
  );
}
