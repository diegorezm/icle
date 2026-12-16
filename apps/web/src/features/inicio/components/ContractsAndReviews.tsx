import { Button } from "@icle/ui";
import clsx from "clsx";
import type { HomeViewModel } from "../hooks/useHome";

/** Contratos do dia (com baú de XP) e lista limpa das revisões vencidas. */
export function ContractsAndReviews({
  view,
  onReview,
}: {
  view: HomeViewModel;
  onReview: () => void;
}) {
  const doneCount = view.contracts.filter((c) => c.done).length;
  const totalBonus = view.contracts.reduce((sum, c) => sum + c.rewardXp, 0);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="rounded-lg border-2 border-ink bg-paper-raised px-3.5 py-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2 border-b-[1.5px] border-dashed border-rule pb-1.5">
          <strong className="text-[13.5px] font-extrabold">
            Contratos do dia · {doneCount}/{view.contracts.length}
          </strong>
          <span className="inline-flex items-center gap-1 rounded-[5px] border-[1.5px] border-ink bg-gold/45 px-2 py-0.5 text-[11px] font-extrabold">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="8" width="18" height="12" rx="2" fill="var(--color-gold)" />
              <path d="M3 12h18M10 12v3h4v-3" />
            </svg>
            +{totalBonus} XP
          </span>
        </div>

        <ul className="flex flex-col gap-1.5">
          {view.contracts.map((contract) => (
            <li
              key={contract.id}
              className="flex items-center justify-between gap-2 text-[13px] font-bold"
            >
              <span className={clsx(contract.done && "text-ink-muted line-through")}>
                {contract.done ? "✓ " : "○ "}
                {contract.title}
                {contract.target > 1 ? ` (${contract.progress}/${contract.target})` : ""}
              </span>
              <span className="flex-none font-extrabold">+{contract.rewardXp} XP</span>
            </li>
          ))}
        </ul>
      </div>

      {view.dueCount > 0 ? (
        <div className="flex flex-1 flex-col rounded-lg border-2 border-ink bg-card-boss px-3.5 py-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2 border-b-[1.5px] border-dashed border-ink/25 pb-1.5">
            <strong className="text-[13.5px] font-extrabold text-rose-strong">
              Revisões vencidas · {view.dueCount}
            </strong>
            <Button variant="gold" onClick={onReview} className="min-h-8 px-3 py-1 text-xs">
              Revisar
            </Button>
          </div>
          <ul className="flex flex-col gap-1">
            {view.reviews.map((review) => (
              <li
                key={review.id}
                className="flex items-center justify-between gap-2 border-b border-dashed border-ink/15 py-0.5 text-xs font-bold last:border-b-0"
              >
                <span className="truncate text-ink">{review.topic}</span>
                <span className="flex-none font-extrabold text-rose-strong">{review.when}</span>
              </li>
            ))}
          </ul>
          {view.dueCount > view.reviews.length && (
            <span className="mt-auto pt-1.5 text-[11px] font-bold text-ink-muted">
              + {view.dueCount - view.reviews.length} outros pergaminhos aguardando revisão
            </span>
          )}
        </div>
      ) : (
        <div className="mt-auto rounded-lg border-2 border-ink bg-card-done px-3.5 py-2.5 text-xs font-bold text-green-strong">
          Nenhuma revisão vencida. Pergaminhos em dia.
        </div>
      )}
    </div>
  );
}
