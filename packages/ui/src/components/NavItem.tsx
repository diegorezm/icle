import clsx from "clsx";
import type { ReactNode } from "react";
import { Badge } from "./Badge";
import { Icon, type IconName } from "./Icon";

/**
 * Item da navegação lateral (desktop). O ativo é uma placa em vinho com
 * texto claro. Use as classes no `Link` do roteador e o conteúdo dentro.
 */
export const navItemClass = (active: boolean) =>
  clsx(
    "flex min-h-11 items-center gap-2.5 rounded-control border-2 px-2.5 py-1 text-[15px] font-bold no-underline",
    active
      ? "border-ink bg-maroon text-paper-raised shadow-press"
      : "border-transparent text-ink hover:border-rule hover:bg-paper-raised",
  );

export function NavItemContent({
  icon,
  label,
  badge,
  active,
}: {
  icon: IconName;
  label: string;
  badge?: ReactNode;
  active: boolean;
}) {
  return (
    <>
      <Icon name={icon} />
      {label}
      {badge !== undefined && badge !== null && <Badge active={active}>{badge}</Badge>}
    </>
  );
}

/** Placa da barra inferior (celular). Estudar fica em destaque no centro. */
export const tabItemClass = (active: boolean, highlight = false) =>
  clsx(
    "grid min-h-11 justify-items-center gap-px rounded-control border-2 py-1 text-[11px] font-extrabold no-underline",
    highlight
      ? "-mt-3 border-ink bg-teal-strong text-paper-raised shadow-press"
      : active
        ? "border-ink bg-maroon text-paper-raised"
        : "border-transparent text-ink",
  );

export function TabItemContent({ icon, label }: { icon: IconName; label: string }) {
  return (
    <>
      <Icon name={icon} className="size-5" />
      {label}
    </>
  );
}

export type CodexTabColor = "tab1" | "tab2" | "tab3" | "tab4" | "tab5";

const TAB_BG: Record<CodexTabColor, string> = {
  tab1: "bg-[var(--color-tab-1)]",
  tab2: "bg-[var(--color-tab-2)]",
  tab3: "bg-[var(--color-tab-3)]",
  tab4: "bg-[var(--color-tab-4)]",
  tab5: "bg-[var(--color-tab-5)]",
};

/** Aba colorida de livro/menu RPG no topo do Códice (desktop). */
export const codexTabClass = (
  active: boolean,
  variant: "default" | "play" | "live" = "default",
  color: CodexTabColor = "tab1",
) =>
  clsx(
    "relative inline-flex min-h-11 items-center justify-center gap-2 rounded-t-[10px] border-[2.5px] border-ink px-4 pt-2 pb-2 text-sm font-extrabold tracking-wide uppercase no-underline transition-transform",
    variant === "live" ? "bg-rose-strong text-paper-raised" : `${TAB_BG[color]} text-[#1e1712]`,
    active
      ? "z-20 translate-y-0 border-b-paper opacity-100 shadow-[inset_0_2px_0_rgba(255,255,255,0.35)]"
      : "z-10 translate-y-[4px] opacity-85 hover:translate-y-[1px] hover:opacity-100",
  );

/** Seta dourada de seleção estilo JRPG para listas do Códice. */
export function CodexCursor({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={clsx("h-3.5 w-5 flex-none", className)}
      aria-hidden="true"
    >
      <path
        d="M2 6h9V2l11 6-11 6v-4H2z"
        fill="var(--color-gold)"
        stroke="var(--color-ink)"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </svg>
  );
}
