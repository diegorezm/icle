import clsx from "clsx";
import { useEffect, useRef } from "react";
import rough from "roughjs";
import { type GameStageId, getGameStage } from "../themes";

/** Vinhas botânicas desenhadas à mão nos cantos do Menu RPG. */
export function CornerVines() {
  return (
    <>
      <svg className="pointer-events-none absolute top-0 left-0 z-20 h-16 w-20 sm:h-20 sm:w-24" viewBox="0 0 96 80" aria-hidden="true">
        <path d="M4 58 C 4 24, 10 8, 54 6" fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M18 18 C 8 10, 6 2, 16 4 C 24 6, 22 14, 18 18 Z" fill="var(--color-green)" stroke="var(--color-ink)" strokeWidth="2" />
        <path d="M36 9 C 34 1, 44 0, 46 7 C 42 12, 37 11, 36 9 Z" fill="var(--color-row-active)" stroke="var(--color-ink)" strokeWidth="2" />
        <path d="M8 38 C 1 36, 1 26, 9 28 C 13 32, 11 37, 8 38 Z" fill="var(--color-green)" stroke="var(--color-ink)" strokeWidth="2" />
      </svg>
      <svg className="pointer-events-none absolute top-0 right-0 z-20 h-16 w-20 -scale-x-100 sm:h-20 sm:w-24" viewBox="0 0 96 80" aria-hidden="true">
        <path d="M4 58 C 4 24, 10 8, 54 6" fill="none" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M18 18 C 8 10, 6 2, 16 4 C 24 6, 22 14, 18 18 Z" fill="var(--color-green)" stroke="var(--color-ink)" strokeWidth="2" />
        <path d="M36 9 C 34 1, 44 0, 46 7 C 42 12, 37 11, 36 9 Z" fill="var(--color-row-active)" stroke="var(--color-ink)" strokeWidth="2" />
        <path d="M8 38 C 1 36, 1 26, 9 28 C 13 32, 11 37, 8 38 Z" fill="var(--color-green)" stroke="var(--color-ink)" strokeWidth="2" />
      </svg>
      <svg className="pointer-events-none absolute bottom-0 left-0 z-20 h-12 w-24" viewBox="0 0 112 56" aria-hidden="true">
        <path d="M6 12 C 6 42, 22 50, 96 50" fill="none" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M22 46 C 16 38, 26 34, 30 43 Z" fill="var(--color-green)" stroke="var(--color-ink)" strokeWidth="1.8" />
        <path d="M56 49 C 52 41, 63 39, 66 48 Z" fill="var(--color-row-active)" stroke="var(--color-ink)" strokeWidth="1.8" />
      </svg>
    </>
  );
}

/** Cabeçalho de seção com floreios florais laterais (estilo RPG ilustrado). */
export function FlourishHeading({
  title,
  as: Tag = "h2",
  className,
}: {
  title: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={clsx("flex items-center justify-center gap-2.5", className)}>
      <svg width="42" height="14" viewBox="0 0 46 14" className="shrink-0" aria-hidden="true">
        <path d="M44 7 H16 C10 7 9 3 5 7 C9 11 10 7 16 7" fill="none" stroke="var(--color-ink)" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="8" cy="7" r="3" fill="var(--color-plum)" stroke="var(--color-ink)" strokeWidth="1.5" />
      </svg>
      <Tag className="text-center text-sm font-extrabold tracking-[0.14em] text-ink uppercase sm:text-base">
        {title}
      </Tag>
      <svg width="42" height="14" viewBox="0 0 46 14" className="shrink-0 -scale-x-100" aria-hidden="true">
        <path d="M44 7 H16 C10 7 9 3 5 7 C9 11 10 7 16 7" fill="none" stroke="var(--color-ink)" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="8" cy="7" r="3" fill="var(--color-plum)" stroke="var(--color-ink)" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

/** Seta branca triangular de RPG apontando para o quadrado selecionado. */
export function RpgPointer({ className }: { className?: string }) {
  return (
    <svg className={clsx("animate-pointer size-4 drop-shadow", className)} viewBox="0 0 16 16" aria-hidden="true">
      <polygon points="2,2 14,8 2,14" fill="#fffaf0" stroke="#2c221b" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

/** Moldura orgânica desenhada à mão com Rough.js sobre qualquer contêiner. */
export function RoughFrame({
  seed = 42,
  roughness = 1.25,
  strokeWidth = 2,
  className,
}: {
  seed?: number;
  roughness?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const draw = () => {
      const rect = svg.getBoundingClientRect();
      const w = Math.max(40, Math.round(rect.width));
      const h = Math.max(40, Math.round(rect.height));
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.replaceChildren();
      const rc = rough.svg(svg);
      const node = rc.rectangle(3, 3, w - 6, h - 6, {
        seed,
        roughness,
        bowing: 1.1,
        stroke: "var(--color-ink)",
        strokeWidth,
      });
      svg.appendChild(node);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [seed, roughness, strokeWidth]);

  return (
    <svg
      ref={svgRef}
      className={clsx("pointer-events-none absolute inset-0 h-full w-full", className)}
      aria-hidden="true"
    />
  );
}

/** Ícones coloridos desenhados à mão para cada Fase / Terreno (dirigido pelo `icon` do `scene.json`). */
export function StageIcon({ stageId, className = "size-9" }: { stageId: GameStageId; className?: string }) {
  const icon = getGameStage(stageId)?.icon ?? "star";

  if (icon === "tree")
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M20 33 V13" stroke="#2c221b" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M20 22 C11 19 10 11 18 11 C20 11 20 17 20 22 Z" fill="#9ec464" stroke="#2c221b" strokeWidth="2.2" />
        <path d="M20 18 C29 14 31 7 23 7 C20 7 20 13 20 18 Z" fill="#b7d977" stroke="#2c221b" strokeWidth="2.2" />
      </svg>
    );
  if (icon === "moon")
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M24 9 C15 10 11 18 14 25 C17 31 25 32 30 27 C23 28 19 23 20 17 C20.5 13.5 22 11 24 9 Z" fill="#f7d56b" stroke="#2c221b" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M28 12 L29.5 15 L32.5 16.5 L29.5 18 L28 21 L26.5 18 L23.5 16.5 L26.5 15 Z" fill="#fff2b5" stroke="#2c221b" strokeWidth="1.6" />
      </svg>
    );
  if (icon === "rain")
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M12 22 C9 22 8 17 11 15 C12 10 20 9 23 13 C28 12 32 17 29 22 Z" fill="#a8c9cf" stroke="#2c221b" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M15 26 L13 31 M21 26 L19 31 M27 26 L25 31" stroke="#dceef2" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  if (icon === "pond")
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <ellipse cx="20" cy="24" rx="12" ry="7" fill="#7aa665" stroke="#2c221b" strokeWidth="2.2" />
        <path d="M20 24 L31 21" stroke="#2c221b" strokeWidth="2.2" />
        <circle cx="17" cy="18" r="4" fill="#eb98a8" stroke="#2c221b" strokeWidth="2" />
        <circle cx="17" cy="18" r="1.5" fill="#f7d56b" />
      </svg>
    );
  if (icon === "book")
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x="9" y="10" width="22" height="21" rx="3" fill="#c7776b" stroke="#2c221b" strokeWidth="2.2" />
        <path d="M14 10 V31" stroke="#2c221b" strokeWidth="2" />
        <rect x="18" y="15" width="8" height="5" rx="1" fill="#f7ecd2" stroke="#2c221b" strokeWidth="1.6" />
      </svg>
    );
  if (icon === "castle")
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M10 31 V14 H14 V18 H18 V14 H22 V18 H26 V14 H30 V31 Z" fill="#d98a7c" stroke="#2c221b" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M17 31 V24 C17 22 23 22 23 24 V31 Z" fill="#3a242c" stroke="#2c221b" strokeWidth="2" />
      </svg>
    );
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 8 L23.5 16 L32 17 L25.5 23 L27.5 31.5 L20 27 L12.5 31.5 L14.5 23 L8 17 L16.5 16 Z" fill="#f2c45a" stroke="#2c221b" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

/** Ícone ilustrado colorido para matérias e blocos da Jornada (determinístico por índice ou chefe). */
export function QuestIcon({
  index = 0,
  boss = false,
  className = "size-8 shrink-0",
}: {
  index?: number;
  boss?: boolean;
  className?: string;
}) {
  if (boss) {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M10 18 C10 10 26 10 26 18 C26 22 23 24 23 27 H13 C13 24 10 22 10 18 Z" fill="#f2e6cf" stroke="#2c221b" strokeWidth="2.2" />
        <circle cx="14.5" cy="18" r="2.2" fill="#9c3f49" />
        <circle cx="21.5" cy="18" r="2.2" fill="#9c3f49" />
        <path d="M15 24 V27 M18 24 V27 M21 24 V27" stroke="#2c221b" strokeWidth="1.8" />
      </svg>
    );
  }
  const kind = Math.abs(index) % 6;
  if (kind === 0)
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <circle cx="18" cy="10" r="5.5" fill="#eb8a8a" stroke="#2c221b" strokeWidth="2" />
        <circle cx="25" cy="15.5" r="5.5" fill="#eb8a8a" stroke="#2c221b" strokeWidth="2" />
        <circle cx="22.5" cy="23.5" r="5.5" fill="#eb8a8a" stroke="#2c221b" strokeWidth="2" />
        <circle cx="13.5" cy="23.5" r="5.5" fill="#eb8a8a" stroke="#2c221b" strokeWidth="2" />
        <circle cx="11" cy="15.5" r="5.5" fill="#eb8a8a" stroke="#2c221b" strokeWidth="2" />
        <circle cx="18" cy="18" r="4.8" fill="#f2c45a" stroke="#2c221b" strokeWidth="2" />
      </svg>
    );
  if (kind === 1)
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M18 6 L28 10 V19 C28 25 23 29 18 31 C13 29 8 25 8 19 V10 Z" fill="#6aa0a6" stroke="#2c221b" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M18 12 L21 18 L18 24 L15 18 Z" fill="#f2c45a" stroke="#2c221b" strokeWidth="1.8" />
      </svg>
    );
  if (kind === 2)
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M27 7 C17 8 11 16 10 27 C19 25 26 18 27 7 Z" fill="#f7f1e1" stroke="#2c221b" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M8 29 L24 11" stroke="#2c221b" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  if (kind === 3)
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <path d="M18 30 V10" stroke="#2c221b" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M18 14 C12 10 9 14 13 18 C15 20 18 18 18 18 Z" fill="#7aa65a" stroke="#2c221b" strokeWidth="2" />
        <path d="M18 14 C24 10 27 14 23 18 C21 20 18 18 18 18 Z" fill="#96bf6b" stroke="#2c221b" strokeWidth="2" />
        <circle cx="18" cy="9" r="3.5" fill="#96bf6b" stroke="#2c221b" strokeWidth="2" />
      </svg>
    );
  if (kind === 4)
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <rect x="8" y="8" width="20" height="21" rx="3" fill="#c7776b" stroke="#2c221b" strokeWidth="2.2" />
        <path d="M13 8 V29" stroke="#2c221b" strokeWidth="2" />
        <rect x="17" y="13" width="7" height="5" rx="1" fill="#f7ecd2" stroke="#2c221b" strokeWidth="1.6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path d="M10 30 V14 C10 8 26 8 26 14 V30 Z" fill="#a998bf" stroke="#2c221b" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M18 15 V24 M15 19 H21" stroke="#2c221b" strokeWidth="2" strokeLinecap="round" />
      <path d="M7 30 H29" stroke="#2c221b" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
