import { battleSceneStore, useBattleScene } from "@global/game/battleScene";
import { Crest, Icon, Mascot, Stamp, toRoman } from "@icle/ui";
import clsx from "clsx";
import type { Study } from "../hooks/useStudy";

/**
 * Palco calmo da batalha de estudo: compacto para caber na mesma tela do cronômetro
 * sem forçar rolagem. O Axolote avança em silêncio enquanto o tempo corre.
 */
export function StudyArena({
  study,
  focusMode,
  onToggleFocus,
}: {
  study: Study;
  focusMode: boolean;
  onToggleFocus: () => void;
}) {
  const scene = useBattleScene();
  const plannedMs = (study.plannedMinutes ?? 0) * 60_000;
  const ratio = plannedMs > 0 ? Math.min(1, study.elapsedMs / plannedMs) : 0;
  const hpLeft = plannedMs > 0 ? Math.max(0, Math.round((1 - ratio) * 100)) : 100;
  const completedGoal = plannedMs > 0 && hpLeft === 0;
  const pose = completedGoal ? "comemorando" : study.running ? "estudando" : "parado";

  const nextScene = scene === "estrada" ? "taverna" : "estrada";
  const blockLabel = study.blockNumeral
    ? `Bloco ${toRoman(study.blockNumeral)} · ${study.subject?.name ?? ""}`
    : (study.subject?.name ?? "Estudo livre");

  return (
    <section
      aria-label="Arena de estudo"
      className={clsx(
        "relative flex-none overflow-hidden rounded-[8px] border-2 border-ink shadow-[var(--shadow-sheet)]",
        scene === "taverna"
          ? "bg-gradient-to-b from-wood via-wall to-paper-sunken"
          : "bg-gradient-to-b from-paper-raised via-paper-sunken to-green",
      )}
    >
      {/* Cenário ilustrado de fundo */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 800 155"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {scene === "estrada" ? (
          <>
            <ellipse cx="145" cy="28" rx="36" ry="10" fill="var(--color-paper-raised)" opacity="0.8" />
            <ellipse cx="520" cy="24" rx="42" ry="11" fill="var(--color-paper-raised)" opacity="0.72" />
            <path
              d="M0 84 Q150 54 310 78 T610 76 T800 72 L800 155 L0 155 Z"
              fill="#a8be91"
              stroke="var(--color-ink)"
              strokeWidth="1.6"
            />
            <path
              d="M30 128 Q240 116 440 124 T770 120"
              fill="none"
              stroke="var(--color-paper)"
              strokeWidth="18"
              strokeLinecap="round"
              opacity="0.75"
            />
            <path
              d="M30 128 Q240 116 440 124 T770 120"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="2"
              strokeDasharray="6 6"
              opacity="0.38"
            />
          </>
        ) : (
          <>
            <rect x="0" y="92" width="800" height="63" fill="var(--color-paper-sunken)" />
            <line x1="0" y1="92" x2="800" y2="92" stroke="var(--color-ink)" strokeWidth="2" />
            <circle cx="400" cy="64" r="38" fill="var(--color-gold)" opacity="0.22" />
            <rect
              x="368"
              y="40"
              width="64"
              height="52"
              rx="6"
              fill="var(--color-wood-dark)"
              stroke="var(--color-ink)"
              strokeWidth="2"
            />
            <path
              d="M400 58c8 9 13 15 13 22a13 13 0 0 1-26 0c0-5 3-9 6-13 2 4 5 5 6-1 1-3 1-5 1-8Z"
              fill="var(--color-gold)"
            />
          </>
        )}
      </svg>

      <div className="relative z-10 px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-[190px] max-w-sm flex-1 rounded-control border-2 border-ink bg-paper-raised/95 px-2.5 py-1 shadow-[0_2px_0_var(--color-ink)]">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="truncate text-ink">{blockLabel}</span>
              <span className={clsx("flex-none", completedGoal ? "text-green-strong" : "text-rose-strong")}>
                {plannedMs > 0 ? (completedGoal ? "Meta atingida!" : `${hpLeft}% restante`) : "Estudo livre"}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-sm border border-ink bg-paper-sunken">
              <div
                className={clsx(
                  "h-full transition-[width] duration-300",
                  completedGoal ? "bg-green-strong" : "bg-rose-strong",
                )}
                style={{ width: `${plannedMs > 0 ? (completedGoal ? 100 : hpLeft) : study.running ? 100 : 25}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => battleSceneStore.set(nextScene)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-control border-2 border-ink bg-paper-raised px-2.5 py-1 text-xs font-extrabold text-ink shadow-[0_2px_0_var(--color-ink)] hover:bg-card-now"
              title="Alternar cenário de estudo"
            >
              <Icon name={scene === "estrada" ? "flame" : "map"} className="size-3.5" />
              <span>{scene === "estrada" ? "Lareira" : "Estrada"}</span>
            </button>

            <button
              type="button"
              onClick={onToggleFocus}
              aria-pressed={focusMode}
              className={clsx(
                "inline-flex min-h-8 items-center gap-1.5 rounded-control border-2 border-ink px-2.5 py-1 text-xs font-extrabold shadow-[0_2px_0_var(--color-ink)] transition",
                focusMode ? "bg-maroon text-paper-raised" : "bg-paper-raised text-ink hover:bg-card-now",
              )}
            >
              <Icon name="star" className="size-3.5" />
              <span>{focusMode ? "Sair do foco" : "Modo foco"}</span>
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-end justify-around gap-4">
          <div className="flex items-end gap-2">
            <Mascot
              skin={study.playerSkin}
              hat={study.playerHat}
              pose={pose}
              idle={!study.running}
              className="w-[74px] sm:w-[84px]"
            />
            <span className="mb-1 rounded-sm border-2 border-ink bg-paper-raised px-2 py-0.5 text-[11px] font-extrabold text-ink">
              Nv. {study.playerLevel} · {study.running ? "Em foco" : completedGoal ? "Vitória!" : "Pronto"}
            </span>
          </div>

          <div
            className={clsx(
              "relative flex max-w-[230px] items-center gap-2.5 rounded border-2 border-ink px-2.5 py-2 shadow-[3px_3px_0_color-mix(in_srgb,var(--color-ink)_28%,transparent)]",
              completedGoal ? "bg-card-done" : "bg-card-now shadow-[inset_0_0_0_2px_var(--color-gold)]",
            )}
          >
            {study.subject && <Crest name={study.subject.name} index={study.subjectIndex} size={34} />}
            <div className="min-w-0 text-left">
              <div className="line-clamp-2 text-xs font-extrabold leading-tight text-ink">
                {study.topic ?? "Assunto da sessão"}
              </div>
              <div className="mt-0.5 text-[11px] font-bold text-ink-muted">+{study.preview} XP previstos</div>
              {completedGoal && (
                <div className="mt-1">
                  <Stamp animate>Concluída</Stamp>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
