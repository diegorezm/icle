import clsx from "clsx";
import type { ReactNode } from "react";
import { FlourishHeading } from "./RpgDecor";

/**
 * Painel interno de conteúdo dentro do Menu RPG.
 * O título vive dentro do fluxo da folha (com floreios florais), evitando cortes em containers roláveis.
 */
export function Sheet({
  title,
  tone,
  headingLevel = "h2",
  className,
  children,
}: {
  title?: string;
  tone?: "teal" | "gold" | "maroon";
  ribbonSize?: "sm" | "md" | "lg";
  headingLevel?: "h1" | "h2";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      data-tone={tone}
      className={clsx(
        "relative min-w-0 rounded-[12px] border-2 border-ink bg-paper-raised p-4",
        "shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_18%,transparent)]",
        className,
      )}
    >
      {title && (
        <div className="mb-3 flex-none border-b-2 border-dotted border-ink/20 pb-2.5">
          <FlourishHeading title={title} as={headingLevel} />
        </div>
      )}
      {children}
    </section>
  );
}
