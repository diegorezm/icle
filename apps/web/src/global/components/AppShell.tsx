import { elapsedMs, ensureWeekTarget, formatClock } from "@icle/domain";
import { BottomSheet, CornerVines, PixelWorldCanvas, useRpgEntrance } from "@icle/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import clsx from "clsx";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { CelebrationOverlay } from "../celebrations/CelebrationOverlay";
import { useCelebration } from "../celebrations/celebrationStore";
import { useGameStage } from "../game/battleScene";
import { useLayout } from "../hooks/useLayout";
import { usePlayer } from "../hooks/usePlayer";
import { useActiveExamId } from "../store/queries";
import { useStoreActions } from "../store/useStore";
import { TimerTicker } from "../timer/TimerTicker";
import { useNow, useTimerState } from "../timer/timerStore";
import { DesktopBeam, MobileBeam } from "./Beam";
import { CodexDock, CodexSubNav, CodexTabs } from "./Navigation";
import { codexTabForPath, visibleSubEntries } from "./navEntries";
import { PlayerCard } from "./PlayerCard";
import { ReviewReminders } from "./ReviewReminders";
import { SyncBanner } from "./SyncBanner";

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
 * Moldura do app logado: mantém um único PixelWorldCanvas, Companions e árvore estável
 * de conteúdo (sem desmontar ao alternar entre Menu RPG e Modo Jogo em `/estudar`).
 */
function LivePixelWorld({
  stageId,
  isFullGame,
  skin,
  hat,
}: {
  stageId: ReturnType<typeof useGameStage>;
  isFullGame: boolean;
  skin: ReturnType<typeof usePlayer>["player"]["skin"];
  hat: ReturnType<typeof usePlayer>["player"]["hat"];
}) {
  const timer = useTimerState();
  const now = useNow(isFullGame && Boolean(timer?.runningSince));
  const counterText = isFullGame && timer ? formatClock(elapsedMs(timer, now)) : undefined;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-wall">
      <PixelWorldCanvas
        stageId={stageId}
        playing={isFullGame && Boolean(timer?.runningSince)}
        paused={!isFullGame}
        skin={skin}
        hat={hat}
        counterText={counterText}
      />
    </div>
  );
}

export function AppShell({ userName, children }: { userName?: string | null; children: ReactNode }) {
  const view = usePlayer(userName);
  const { mobile } = useLayout();
  const stageId = useGameStage();
  const timer = useTimerState();
  const celebration = useCelebration();
  const [profile, setProfile] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  useWeekSnapshot();

  const path = useRouterState({ select: (s) => s.location.pathname });
  const activeTab = codexTabForPath(path);
  const isOnboarding = path === "/comecar";
  const isFullGame = path === "/estudar" && (Boolean(timer) || Boolean(celebration?.inGame));
  const hasSubNav = !isOnboarding && !isFullGame && visibleSubEntries(activeTab, view.usesMockExams).length > 1;

  useRpgEntrance(stageRef, isFullGame ? "full-game" : path);

  const page = (
    <div
      ref={stageRef}
      key={path}
      className={clsx(
        !isFullGame && "codex-page-stage",
        isFullGame
          ? "h-full w-full"
          : mobile
            ? undefined
            : "flex min-h-0 flex-1 flex-col",
      )}
    >
      {!isFullGame && <SyncBanner />}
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

  return (
    <div
      className={clsx(
        "relative flex flex-col",
        isFullGame || !mobile ? "h-dvh overflow-hidden" : "min-h-dvh",
      )}
    >
      {/* Mundo vivo persistente (pausado atrás do menu RPG; ativo só no Modo Jogo) */}
      <LivePixelWorld
        stageId={stageId}
        isFullGame={isFullGame}
        skin={view.player.skin}
        hat={view.player.hat}
      />

      {/* Escurecimento suave apenas quando o Menu RPG está aberto */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: isFullGame ? 0 : 1,
          background:
            "radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--color-wall) 46%, transparent), color-mix(in srgb, var(--color-wall) 84%, #000))",
        }}
      />

      {/* Camada de interface (estável para preservar estado de filhos e cronômetro) */}
      <div className={clsx("relative z-20 flex flex-1 flex-col", (isFullGame || !mobile) && "min-h-0 overflow-hidden")}>
        {skipLink}

        {!isFullGame && (mobile ? (
          <MobileBeam view={view} onOpenProfile={() => setProfile(true)} />
        ) : (
          <DesktopBeam view={view} onOpenProfile={() => setProfile(true)} />
        ))}

        {mobile && hasSubNav && (
          <div className="px-2.5 pt-2">
            <CodexSubNav dueReviews={view.dueReviews} showMockExams={view.usesMockExams} variant="strip" />
          </div>
        )}

        <div
          className={clsx(
            "flex flex-1 flex-col",
            isFullGame
              ? "h-full min-h-0 w-full"
              : mobile
                ? "px-2.5 pt-2.5 pb-28"
                : "mx-auto min-h-0 w-full max-w-[1320px] px-4 pt-2.5 pb-3.5 sm:px-5",
          )}
        >
          {!mobile && !isOnboarding && !isFullGame && (
            <div className="flex-none">
              <CodexTabs dueReviews={view.dueReviews} />
            </div>
          )}

          <main
            id="conteudo"
            className={clsx(
              "relative flex flex-1 flex-col",
              isFullGame
                ? "h-full min-h-0 w-full"
                : mobile
                  ? "storybook-paper rounded border-[2.5px] border-ink px-3 py-3.5 shadow-[var(--shadow-sheet)]"
                  : "storybook-paper z-10 min-h-0 overflow-hidden rounded-[14px] border-[3px] border-ink px-5 py-4 shadow-[var(--shadow-sheet)]",
            )}
          >
            {!mobile && !isFullGame && <CornerVines />}

            <div
              className={clsx(
                "relative z-10 flex flex-1 flex-col",
                isFullGame
                  ? "h-full min-h-0 w-full"
                  : !mobile && "min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain pr-0.5",
              )}
            >
              {page}
            </div>
          </main>

          {!mobile && hasSubNav && (
            <CodexSubNav dueReviews={view.dueReviews} showMockExams={view.usesMockExams} variant="bottom" />
          )}
        </div>

        {mobile && !isFullGame && <CodexDock dueReviews={view.dueReviews} />}
      </div>

      <Companions />
      {profileSheet}
    </div>
  );
}
