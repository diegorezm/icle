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

/** Aba trapezoidal do Códice da Guilda (desktop). */
export const codexTabClass = (active: boolean, variant: "default" | "play" | "live" = "default") =>
  clsx(
    "relative inline-flex min-h-11 items-center justify-center gap-2 rounded-t-[9px] border-2 border-b-0 border-ink px-3.5 pt-2 pb-2.5 text-sm font-extrabold no-underline transition",
    active
      ? clsx(
          "z-10 translate-y-[2px] bg-paper text-ink",
          variant === "live"
            ? "shadow-[inset_0_4px_0_var(--color-rose-strong)]"
            : variant === "play"
              ? "shadow-[inset_0_4px_0_var(--color-teal-strong)]"
              : "shadow-[inset_0_4px_0_var(--color-maroon)]",
        )
      : variant === "live"
        ? "translate-y-[2px] bg-rose-strong text-paper-raised hover:translate-y-0 hover:brightness-105"
        : variant === "play"
          ? "translate-y-[2px] bg-teal-strong text-paper-raised hover:translate-y-0 hover:brightness-105"
          : "translate-y-[3px] bg-paper-sunken text-ink-muted hover:translate-y-[1px] hover:bg-paper-raised hover:text-ink",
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
