import type { ReactNode } from "react";

/** Cabeçalho de folha secundária: título legível em negrito e dica à direita. */
export function SheetHead({ title, hint }: { title: string; hint?: ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-2">
      <h2 className="text-lg font-extrabold leading-tight">{title}</h2>
      {hint && <span className="text-xs text-ink-muted">{hint}</span>}
    </div>
  );
}
