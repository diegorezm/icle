import { PendingCompletionsCard } from "@global/timer/PendingCompletionsCard";
import { BottomSheet, buttonClass, Mascot, Sheet } from "@icle/ui";
import { useLayout } from "@global/hooks/useLayout";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { Study } from "../hooks/useStudy";
import { RegisterForm } from "./RegisterForm";
import { StudyArena } from "./StudyArena";
import { StudySetupPanel } from "./StudySetupPanel";
import { TimerSheet } from "./TimerSheet";

/**
 * Estudar (O Jogo). Desktop: arena compacta + cronômetro e preparo/registro lado a lado
 * cabendo inteiros na viewport sem rolagem de página. Celular: fluxo vertical com registro em folha.
 */
export function StudyView({ study }: { study: Study }) {
  const { mobile } = useLayout();
  const [focusMode, setFocusMode] = useState(false);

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

  const arena = (
    <StudyArena
      study={study}
      focusMode={focusMode}
      onToggleFocus={() => setFocusMode((v) => !v)}
    />
  );

  if (mobile)
    return (
      <div className="flex flex-col gap-4">
        <PendingCompletionsCard />
        {arena}
        <TimerSheet study={study} />
        <BottomSheet open={study.registering} onOpenChange={study.setRegistering} title="Registro">
          <RegisterForm study={study} />
        </BottomSheet>
      </div>
    );

  if (focusMode && !study.registering)
    return (
      <div className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col gap-3">
        {arena}
        <div className="min-h-0 flex-1">
          <TimerSheet study={study} compactDesktop />
        </div>
      </div>
    );

  return (
    <div className="flex h-full min-h-0 flex-col gap-5">
      <PendingCompletionsCard />
      {arena}
      <div className="grid min-h-0 flex-1 gap-3.5 lg:grid-cols-2">
        <TimerSheet study={study} compactDesktop />
        <Sheet
          title={study.registering ? "Registro" : "Preparo da sessão"}
          tone="gold"
          ribbonSize="sm"
          className="flex h-full min-h-0 flex-col pt-7"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            {study.registering ? (
              <RegisterForm study={study} onCancel={() => study.setRegistering(false)} />
            ) : (
              <StudySetupPanel study={study} />
            )}
          </div>
        </Sheet>
      </div>
    </div>
  );
}
