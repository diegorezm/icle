import { BottomSheet } from "@icle/ui";
import { ensureWeekTarget } from "@icle/domain";
import { useRouterState } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { CelebrationOverlay } from "../celebrations/CelebrationOverlay";
import { useLayout } from "../hooks/useLayout";
import { usePlayer } from "../hooks/usePlayer";
import { useActiveExamId } from "../store/queries";
import { useStoreActions } from "../store/useStore";
import { TimerTicker } from "../timer/TimerTicker";
import { DesktopBeam, MobileBeam } from "./Beam";
import { TabBar } from "./Navigation";
import { PlayerCard } from "./PlayerCard";
import { ReviewReminders } from "./ReviewReminders";
import { SyncBanner } from "./SyncBanner";
import { wall } from "./wall";

/** Salva o retrato da meta da semana do concurso ativo assim que ela começa. */
function useWeekSnapshot() {
  const { update } = useStoreActions();
  const examId = useActiveExamId();
  useEffect(() => {
    if (examId) update((data) => ensureWeekTarget(data, examId));
  }, [examId, update]);
}

/** Peças sem desenho próprio que acompanham todo o app logado. */
function Companions() {
  return (
    <>
      <TimerTicker />
      <ReviewReminders />
      <CelebrationOverlay />
    </>
  );
}

/**
 * Moldura do app logado. No desktop: viga enxuta no topo com navegação,
 * campanha ativa e ficha em diálogo. No celular: viga compacta, retrato e
 * barra inferior com cinco placas.
 */
export function AppShell({ userName, children }: { userName?: string | null; children: ReactNode }) {
  const view = usePlayer(userName);
  const { mobile } = useLayout();
  const [profile, setProfile] = useState(false);
  useWeekSnapshot();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const page = (
    <div key={path} className="animate-rise">
      <SyncBanner />
      {children}
    </div>
  );
  const skipLink = (
    <a
      href="#conteudo"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:border-2 focus:border-ink focus:bg-paper-raised focus:px-3 focus:py-2 focus:font-bold focus:text-ink"
    >
      Pular para o conteúdo
    </a>
  );

  if (mobile)
    return (
      <div className={wall}>
        {skipLink}
        <MobileBeam view={view} onOpenProfile={() => setProfile(true)} />
        <main id="conteudo" className="px-2.5 pt-4 pb-28">
          {page}
        </main>
        <TabBar dueReviews={view.dueReviews} showMockExams={view.usesMockExams} />
        <Companions />
        <BottomSheet open={profile} onOpenChange={setProfile} title="Sua ficha">
          <PlayerCard view={view} />
        </BottomSheet>
      </div>
    );

  return (
    <div className={wall}>
      {skipLink}
      <DesktopBeam view={view} onOpenProfile={() => setProfile(true)} />
      <main id="conteudo" className="mx-auto max-w-[1440px] min-w-0 px-5 pt-5 pb-6">
        {page}
      </main>
      <Companions />
      <BottomSheet open={profile} onOpenChange={setProfile} title="Sua ficha">
        <PlayerCard view={view} />
      </BottomSheet>
    </div>
  );
}
