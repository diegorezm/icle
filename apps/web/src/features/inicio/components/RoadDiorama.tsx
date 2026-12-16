import { Art, Mascot } from "@icle/ui";
import clsx from "clsx";
import { useEffect, useRef } from "react";
import type { HomeViewModel, RoadCard } from "../hooks/useHome";

/**
 * Estrada do Reino (Diorama 5A): cenário panorâmico ilustrado com colinas,
 * riacho, bandeirinhas nos blocos feitos, Axolote no bloco atual e castelo
 * com barra de escudos do Chefe do Simulado.
 */
export function RoadDiorama({
  view,
  mobile,
  selectedKey,
  onSelect,
}: {
  view: HomeViewModel;
  mobile: boolean;
  selectedKey: string;
  onSelect: (card: RoadCard) => void;
}) {
  const currentRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (mobile) currentRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [mobile, view.position]);

  return (
    <section
      aria-label={`Volta ${view.lap} — Estrada do Reino`}
      className="relative overflow-hidden rounded-[10px] border-[2.5px] border-ink bg-gradient-to-b from-paper via-paper-sunken/90 to-green shadow-[3px_4px_0_color-mix(in_srgb,var(--color-ink)_28%,transparent)]"
    >
      {/* Cenário ilustrado de fundo */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 800 155"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <ellipse cx="145" cy="34" rx="34" ry="12" fill="var(--color-paper-raised)" opacity="0.8" />
        <ellipse cx="475" cy="28" rx="44" ry="13" fill="var(--color-paper-raised)" opacity="0.75" />
        <path
          d="M0 78 Q120 42 255 72 T540 68 T800 62 L800 155 L0 155 Z"
          fill="#a8be91"
          stroke="var(--color-ink)"
          strokeWidth="1.6"
        />
        <g fill="var(--color-green-strong)" stroke="var(--color-ink)" strokeWidth="1.5">
          <polygon points="56,64 68,36 80,64" />
          <polygon points="82,68 92,46 102,68" />
          <polygon points="622,64 634,34 646,64" />
          <polygon points="648,68 658,44 668,68" />
        </g>
        {view.usesMockExams && (
          <g fill="var(--color-wood)" stroke="var(--color-ink)" strokeWidth="1.6">
            <rect x="676" y="42" width="44" height="34" rx="2" />
            <path d="M676 42 V34 h9 v8 h8 v-8 h10 v8 h8 v-8 h9 v8" />
            <polygon points="698,22 712,34 684,34" fill="var(--color-maroon)" />
          </g>
        )}
        <path d="M445 68 Q432 108 468 155 L498 155 Q462 108 470 68 Z" fill="var(--color-teal)" opacity="0.72" />
        <path
          d="M25 120 Q200 106 390 116 T775 112"
          fill="none"
          stroke="var(--color-rule)"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M25 120 Q200 106 390 116 T775 112"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="2"
          strokeDasharray="6 6"
          opacity="0.45"
        />
      </svg>

      <div className="relative z-10 px-3 pt-2.5 pb-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-[6px] border-2 border-ink bg-maroon px-2.5 py-0.5 text-paper-raised shadow-[0_2px_0_var(--color-ink)]">
            <h1 className="font-title text-[22px] leading-none">
              Volta {view.lap} · Estrada do Reino
            </h1>
            <span className="text-xs font-extrabold opacity-90">
              Bloco {view.position} de {view.blocks}
            </span>
          </div>

          {view.usesMockExams && (
            <div className="inline-flex items-center gap-2 rounded-[6px] border-2 border-ink bg-paper-raised/95 px-2.5 py-1 text-xs font-extrabold">
              <span>Chefe:</span>
              <span className="h-2 w-14 overflow-hidden rounded-sm border border-ink bg-paper-sunken">
                <i
                  className="block h-full bg-rose-strong"
                  style={{ width: `${view.bossProgressPercent}%` }}
                />
              </span>
              <span className="text-rose-strong">
                {view.bossRemaining === 0
                  ? "pronto!"
                  : `${view.bossRemaining} ${view.bossRemaining === 1 ? "bloco" : "blocos"}`}
              </span>
            </div>
          )}
        </div>

        <div
          className={clsx(
            mobile
              ? "flex snap-x items-end gap-2 overflow-x-auto px-1 pt-1 pb-1 [scrollbar-width:none]"
              : "grid items-end gap-1.5 pt-1",
          )}
          style={
            !mobile
              ? { gridTemplateColumns: `repeat(${Math.max(1, view.cards.length)}, minmax(0, 1fr))` }
              : undefined
          }
        >
          {view.cards.map((card) => {
            const selected = card.key === selectedKey;
            return (
              <button
                key={card.key}
                ref={card.state === "now" ? currentRef : undefined}
                type="button"
                onClick={() => onSelect(card)}
                className={clsx(
                  "flex flex-col items-center gap-0.5 transition hover:-translate-y-0.5",
                  mobile && (card.state === "now" ? "w-[86px] flex-none snap-center" : "w-[74px] flex-none snap-center"),
                )}
              >
                <div className="grid h-11 place-items-end justify-center">
                  {card.state === "done" && (
                    <svg width="22" height="28" viewBox="0 0 24 30" aria-hidden="true">
                      <path d="M6 28V4" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinecap="round" />
                      <path
                        d="M6 5l14 4.5-14 4.5Z"
                        fill="var(--color-green-strong)"
                        stroke="var(--color-ink)"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {card.state === "now" && (
                    <Mascot skin={view.skin} hat={view.hat} idle className="w-11" alt="Você está aqui" />
                  )}
                  {card.state === "boss" && (
                    <Art name="chefe.ameacando" className="w-10" alt="Chefe do simulado" />
                  )}
                </div>

                <div
                  className={clsx(
                    "w-full rounded-[6px] border-2 px-1 py-1 text-center shadow-[0_3px_0_var(--color-ink)]",
                    card.state === "done" && "border-green-strong bg-card-done",
                    card.state === "now" &&
                      "border-ink bg-card-now shadow-[inset_0_0_0_2px_var(--color-gold),0_3px_0_var(--color-ink)]",
                    card.state === "next" && "border-ink bg-paper-raised",
                    card.state === "boss" && "border-maroon bg-card-boss",
                    selected && "ring-2 ring-teal-strong ring-offset-1",
                  )}
                >
                  <b
                    className={clsx(
                      "font-title block text-[16px] leading-none",
                      card.state === "boss" && "text-maroon",
                    )}
                  >
                    {card.numeral}
                    {card.state === "done" ? " ✓" : ""}
                  </b>
                  <span className="mt-0.5 block truncate text-[11px] font-extrabold">
                    {card.shortSubject}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
