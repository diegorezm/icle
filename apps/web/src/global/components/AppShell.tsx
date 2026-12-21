import { BottomSheet } from "@icle/ui";
import { ensureWeekTarget } from "@icle/domain";
import { Link, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { CelebrationOverlay } from "../celebrations/CelebrationOverlay";
import { useLayout } from "../hooks/useLayout";
import { usePlayer } from "../hooks/usePlayer";
import { useActiveExamId } from "../store/queries";
import { useStoreActions } from "../store/useStore";
import { TimerTicker } from "../timer/TimerTicker";
import { DesktopBeam, MobileBeam } from "./Beam";
import { CodexDialogue, CodexDock, CodexSubNav, CodexTabs } from "./Navigation";
import { codexTabForPath, visibleSubEntries } from "./navEntries";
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
 * Moldura do app logado (Códice da Guilda).
 * Desktop: viga superior com HUD + 5 abas trapezoidais conectadas à folha do Códice + caixa do Escriba.
 * Celular: viga compacta + sub-abas contextuais + dock inferior com os mesmos 5 pilares (zero "Mais").
 */
export function AppShell({ userName, children }: { userName?: string | null; children: ReactNode }) {
  const view = usePlayer(userName);
  const { mobile } = useLayout();
  const [profile, setProfile] = useState(false);
  useWeekSnapshot();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isOnboarding = path === "/comecar";
  const hasSubNav = !isOnboarding && visibleSubEntries(codexTabForPath(path), view.usesMockExams).length > 1;

  const page = (
    <div key={path} className={mobile ? "codex-page-stage" : "codex-page-stage flex min-h-0 flex-1 flex-col"}>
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

  const profileSheet = (
    <BottomSheet open={profile} onOpenChange={setProfile} title="Sua ficha">
      <PlayerCard view={view} />
      <div className="mt-3 flex gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
        <Link
          to="/conquistas"
          onClick={() => setProfile(false)}
          className="flex min-h-10 flex-1 items-center justify-center rounded-control border-2 border-ink bg-paper-raised px-3 text-xs font-extrabold text-ink no-underline hover:bg-card-now"
        >
          Abrir Mochila
        </Link>
        <Link
          to="/conta"
          onClick={() => setProfile(false)}
          className="flex min-h-10 flex-1 items-center justify-center rounded-control border-2 border-ink bg-paper-raised px-3 text-xs font-extrabold text-ink no-underline hover:bg-card-now"
        >
          Conta e sync
        </Link>
      </div>
    </BottomSheet>
  );

  if (mobile)
    return (
      <div className={wall}>
        {skipLink}
        <MobileBeam view={view} onOpenProfile={() => setProfile(true)} />
        {hasSubNav && (
          <div className="border-b-2 border-ink/25 bg-paper-sunken/85 px-2.5 pt-2 pb-1">
            <CodexSubNav dueReviews={view.dueReviews} showMockExams={view.usesMockExams} />
          </div>
        )}
        <main id="conteudo" className="px-2.5 pt-3.5 pb-28">
          {page}
          <CodexDialogue view={view} className="mt-4" />
        </main>
        <CodexDock dueReviews={view.dueReviews} />
        <Companions />
        {profileSheet}
      </div>
    );

  return (
    <div className={`${wall} flex h-dvh flex-col overflow-hidden`}>
      {skipLink}
      <DesktopBeam view={view} onOpenProfile={() => setProfile(true)} />
      <div className="mx-auto flex w-full max-w-[1360px] flex-1 min-h-0 flex-col px-5 pt-3 pb-4">
        {!isOnboarding && (
          <div className="flex-none">
            <CodexTabs dueReviews={view.dueReviews} />
          </div>
        )}
        <main
          id="conteudo"
          className="relative flex flex-1 min-h-0 flex-col overflow-hidden rounded border-2 border-ink bg-paper/90 px-4 py-3.5 shadow-[var(--shadow-sheet)]"
        >
          {hasSubNav && (
            <div className="mb-3 flex-none">
              <CodexSubNav dueReviews={view.dueReviews} showMockExams={view.usesMockExams} />
            </div>
          )}
          <div className="flex flex-1 min-h-0 flex-col overflow-y-auto overflow-x-hidden overscroll-contain pt-3.5 pr-0.5">
            {page}
          </div>
          <CodexDialogue view={view} className="mt-2.5 flex-none" />
        </main>
      </div>
      <Companions />
      {profileSheet}
    </div>
  );
}
