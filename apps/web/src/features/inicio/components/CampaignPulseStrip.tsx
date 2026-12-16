import { Icon, Sheet, XpBar } from "@icle/ui";
import { Link } from "@tanstack/react-router";
import type { HomeViewModel } from "../hooks/useHome";

/**
 * Faixa inferior enxuta de pulso da campanha (desktop): aproveita a altura da
 * tela sem poluir com listas longas, dando leitura imediata e atalhos rápidos.
 */
export function CampaignPulseStrip({ view }: { view: HomeViewModel }) {
  const { pulse } = view;
  const deadlineText =
    pulse.daysToExam === null
      ? "Sem data definida · ritmo contínuo"
      : pulse.daysToExam > 0
        ? `${view.usesMockExams ? "Prova" : "Meta"} em ${pulse.daysToExam} ${pulse.daysToExam === 1 ? "dia" : "dias"}`
        : pulse.daysToExam === 0
          ? view.usesMockExams
            ? "A prova é hoje"
            : "A meta é hoje"
          : "Campanha concluída";

  return (
    <section aria-label="Pulso da campanha" className="grid gap-3.5 md:grid-cols-3">
      <Link to="/materias" className="block transition hover:-translate-y-0.5">
        <Sheet className="h-full pt-3.5 pb-3.5">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="book" className="size-4 text-ink" />
              Cobertura do plano
            </span>
            <span className="text-teal-strong">Ver matérias →</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <b className="font-title text-[30px] leading-none">{pulse.coveragePercent}%</b>
            <span className="text-xs font-bold text-ink-muted">
              {pulse.studiedTopics} de {pulse.totalTopics} assuntos estudados
            </span>
          </div>
          <XpBar
            value={pulse.coveragePercent / 100}
            label={`Cobertura: ${pulse.coveragePercent}%`}
            className="mt-2 h-2.5"
          />
        </Sheet>
      </Link>

      <Link to="/desempenho" className="block transition hover:-translate-y-0.5">
        <Sheet className="h-full pt-3.5 pb-3.5">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="chart" className="size-4 text-ink" />
              Aproveitamento (6 semanas)
            </span>
            <span className="text-teal-strong">Desempenho →</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <b className="font-title text-[30px] leading-none">
              {pulse.accuracyPercent !== null ? `${pulse.accuracyPercent}%` : "—"}
            </b>
            <span className="text-xs font-bold text-ink-muted">
              {pulse.recentQuestions > 0
                ? `${pulse.recentQuestions} questões resolvidas no período`
                : "Registre questões nas sessões para acompanhar"}
            </span>
          </div>
          <p className="mt-2 text-xs font-bold text-ink-muted">
            {view.exam.name} · Volta {view.lap} em andamento
          </p>
        </Sheet>
      </Link>

      <Link to="/oraculo" className="block transition hover:-translate-y-0.5">
        <Sheet className="h-full pt-3.5 pb-3.5">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="flame" className="size-4 text-rose-strong" />
              Constância & Oráculo
            </span>
            <span className="text-teal-strong">Abrir Oráculo →</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <b className="font-title text-[30px] leading-none">{pulse.streakWeeks}</b>
            <span className="text-xs font-bold text-ink-muted">
              {pulse.streakWeeks === 1 ? "semana na meta" : "semanas seguidas na meta"}
            </span>
          </div>
          <p className="mt-2 text-xs font-bold text-ink-muted">{deadlineText}</p>
        </Sheet>
      </Link>
    </section>
  );
}
