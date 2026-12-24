import { useCelebration } from "@global/celebrations/celebrationStore";
import { useLayout } from "@global/hooks/useLayout";
import { PendingCompletionsCard } from "@global/timer/PendingCompletionsCard";
import { BottomSheet, buttonClass, Mascot, Sheet } from "@icle/ui";
import { Link } from "@tanstack/react-router";
import type { Study } from "../hooks/useStudy";
import { RegisterForm } from "./RegisterForm";
import { StudyArena } from "./StudyArena";
import { StudyGameHud } from "./StudyGameHud";
import { StudySetupPanel } from "./StudySetupPanel";
import { TimerSheet } from "./TimerSheet";

/**
 * Estudar:
 * - Quando a sessão está iniciada: permanece no Modo Jogo 100% em tela cheia,
 *   com cenário Bayer 4x4 vivo, contador integrado no céu, HUD minimalista e popups in-game
 *   de roteiro e registro (seguido da tela de XP ganho antes de voltar ao menu).
 * - Antes de iniciar (preparo/registro manual sem cronômetro): exibe o painel no Menu RPG.
 */
export function StudyView({ study }: { study: Study }) {
  const { mobile } = useLayout();
  const celebration = useCelebration();

  if (celebration?.inGame) {
    return null;
  }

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

  if (study.started) {
    return <StudyGameHud study={study} />;
  }

  const arena = <StudyArena study={study} />;

  if (mobile)
    return (
      <div className="flex flex-col gap-3.5">
        <PendingCompletionsCard />
        {arena}
        <TimerSheet study={study} />
        <BottomSheet open={study.registering} onOpenChange={study.setRegistering} title="Registro">
          <RegisterForm study={study} />
        </BottomSheet>
      </div>
    );

  return (
    <div className="flex h-full min-h-0 flex-col gap-3.5">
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
