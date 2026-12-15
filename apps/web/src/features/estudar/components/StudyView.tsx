import { PendingCompletionsCard } from "@global/timer/PendingCompletionsCard";
import { BottomSheet, buttonClass, Mascot, Sheet } from "@icle/ui";
import { useLayout } from "@global/hooks/useLayout";
import { Link } from "@tanstack/react-router";
import type { Study } from "../hooks/useStudy";
import { RegisterForm } from "./RegisterForm";
import { TimerSheet } from "./TimerSheet";

/**
 * Estudar. Desktop: cronômetro e registro lado a lado. Celular: o
 * cronômetro, e o registro sobe da base ao tocar em Registrar.
 */
export function StudyView({ study }: { study: Study }) {
  const { mobile } = useLayout();
  if (!study.exam || !study.hasSubjects)
    return (
      <Sheet title="Estudar" headingLevel="h1" className="mx-auto max-w-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <Mascot pose="dormindo" className="w-36" />
          <p>Para estudar, primeiro monte sua campanha de estudo.</p>
          <Link to="/comecar" className={buttonClass()}>
            Começar
          </Link>
        </div>
      </Sheet>
    );

  if (mobile)
    return (
      <div className="flex flex-col gap-[22px]">
        <PendingCompletionsCard />
        <TimerSheet study={study} />
        <BottomSheet open={study.registering} onOpenChange={study.setRegistering} title="Registro">
          <RegisterForm study={study} />
        </BottomSheet>
      </div>
    );

  return (
    <div className="flex flex-col gap-[18px]">
      <PendingCompletionsCard />
      <div className="grid items-start gap-[18px] lg:grid-cols-2">
        <TimerSheet study={study} />
        <Sheet title="Registro" tone="gold" ribbonSize="sm" className="pt-[26px]">
          {study.registering ? (
            <RegisterForm study={study} />
          ) : (
            <div className="flex flex-col gap-3 text-sm text-ink-muted">
              <p>Ao terminar, toque em Registrar. Os minutos do cronômetro já vêm preenchidos.</p>
              <p>Estudou sem o cronômetro? Registre direto: dá para escolher outra data também.</p>
            </div>
          )}
        </Sheet>
      </div>
    </div>
  );
}
