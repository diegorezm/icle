import { type CodexTabColor, codexTabClass, Icon } from "@icle/ui";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import clsx from "clsx";
import { useCallback, useEffect } from "react";
import { useTimerState } from "../timer/timerStore";
import { CODEX_TABS, type CodexTabId, codexTabForPath, isActive, visibleSubEntries } from "./navEntries";

const TAB_COLOR: Record<CodexTabId, CodexTabColor> = {
  jogar: "tab1",
  jornada: "tab2",
  atributos: "tab3",
  mochila: "tab4",
  guilda: "tab5",
};

function usePathname() {
  return useRouterState({ select: (state) => state.location.pathname });
}

/** Cinco abas coloridas do Menu RPG no topo do Códice com atalhos de teclado [Q] e [E]. */
export function CodexTabs({ dueReviews }: { dueReviews: number }) {
  const pathname = usePathname();
  const navigate = useNavigate();
  const activeTab = codexTabForPath(pathname);
  const timer = useTimerState();
  const running = Boolean(timer?.runningSince);

  const stepTab = useCallback(
    (dir: -1 | 1) => {
      const idx = CODEX_TABS.findIndex((t) => t.id === activeTab.id);
      const next = CODEX_TABS[(idx + dir + CODEX_TABS.length) % CODEX_TABS.length];
      void navigate({ to: next.to });
    },
    [activeTab.id, navigate],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(target.tagName)) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (event.key === "q" || event.key === "Q") {
        event.preventDefault();
        stepTab(-1);
      } else if (event.key === "e" || event.key === "E") {
        event.preventDefault();
        stepTab(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stepTab]);

  return (
    <div className="relative z-20 -mb-[2.5px] flex items-end gap-1.5 px-3">
      <button
        type="button"
        onClick={() => stepTab(-1)}
        title="Aba anterior (Q)"
        aria-label="Aba anterior"
        className="mb-1.5 hidden size-7 flex-none cursor-pointer items-center justify-center rounded-sm border-2 border-paper-raised bg-ink text-xs font-extrabold text-paper-raised shadow transition active:scale-90 lg:inline-flex"
      >
        Q
      </button>

      <nav aria-label="Abas do Códice" className="grid flex-1 grid-cols-5 gap-1.5">
        {CODEX_TABS.map((tab) => {
          const active = activeTab.id === tab.id;
          const isPlay = tab.id === "jogar";
          const variant = isPlay ? "play" : "default";
          const badge = tab.id === "jornada" && dueReviews > 0 ? dueReviews : 0;

          return (
            <Link
              key={tab.id}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className={codexTabClass(active, variant, TAB_COLOR[tab.id])}
            >
              <Icon name={tab.icon} className="size-4" />
              <span className="truncate">{tab.label}</span>
              {isPlay && running && (
                <span
                  aria-label="Cronômetro ativo"
                  className="size-2 flex-none rounded-full border border-ink bg-rose-strong"
                />
              )}
              {badge > 0 && (
                <span className="rounded-pill border border-ink bg-rose-strong px-1.5 py-0.5 text-[10px] leading-none font-extrabold text-paper-raised">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => stepTab(1)}
        title="Próxima aba (E)"
        aria-label="Próxima aba"
        className="mb-1.5 hidden size-7 flex-none cursor-pointer items-center justify-center rounded-sm border-2 border-paper-raised bg-ink text-xs font-extrabold text-paper-raised shadow transition active:scale-90 lg:inline-flex"
      >
        E
      </button>
    </div>
  );
}

/** Curva côncava que funde a borda de 3px da página na borda lateral da sub-aba ativa. */
function SubTabFillet({ side }: { side: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      width="9"
      height="10"
      viewBox="0 -1 9 10"
      className={clsx(
        "pointer-events-none absolute -top-[1px]",
        side === "left" ? "-left-[9px]" : "-right-[9px] -scale-x-100",
      )}
    >
      <path
        d="M 0,-1 L 9,-1 L 9,9 L 7.5,9 L 7.5,7.5 A 6,6 0 0 0 1.5,1.5 L 0,1.5 Z"
        fill="var(--color-paper)"
      />
      <path
        d="M 0,1.5 L 1.5,1.5 A 6,6 0 0 1 7.5,7.5 L 7.5,9"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="3"
      />
    </svg>
  );
}

/**
 * Sub-navegação contextual das abas com múltiplas telas (`Jornada` e `Guilda`):
 * - `bottom` (desktop): abas invertidas acopladas na borda inferior do Menu RPG (zero deslocamento lateral).
 * - `strip` (celular): trilha única compacta logo abaixo da viga superior.
 */
export function CodexSubNav({
  dueReviews,
  showMockExams,
  variant = "strip",
}: {
  dueReviews: number;
  showMockExams: boolean;
  variant?: "bottom" | "strip";
}) {
  const pathname = usePathname();
  if (pathname === "/comecar") return null;

  const activeTab = codexTabForPath(pathname);
  const entries = visibleSubEntries(activeTab, showMockExams);
  if (entries.length <= 1) return null;

  if (variant === "bottom") {
    return (
      <nav
        aria-label={`Seções de ${activeTab.label}`}
        className="relative -mt-[3px] flex flex-none items-start justify-center gap-3 px-6"
      >
        {entries.map((entry) => {
          const active = isActive(pathname, entry.to);
          const count = entry.to === "/revisoes" && dueReviews > 0 ? dueReviews : 0;

          return (
            <Link
              key={entry.to}
              to={entry.to}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "relative inline-flex min-h-10 items-center justify-center gap-1.5 rounded-b-[12px] border-[3px] border-t-0 border-ink px-4 text-xs font-extrabold tracking-wide uppercase no-underline transition-transform",
                active
                  ? "codex-subtab-paper z-20 pt-2 pb-2.5 text-ink"
                  : "codex-subtab-recessed z-0 -mt-[1px] pt-2.5 pb-2 text-ink-muted hover:translate-y-[2px] hover:text-ink",
              )}
            >
              {active && (
                <>
                  {/* Ponte superior de 3px para vedar a costura com a página em qualquer zoom */}
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-[2px] h-[3px] bg-paper" />
                  <SubTabFillet side="left" />
                  <SubTabFillet side="right" />
                </>
              )}

              {/* Moldura interna pontilhada de papel cartão */}
              <span
                aria-hidden="true"
                className={clsx(
                  "pointer-events-none absolute inset-x-[4px] top-0 bottom-[5px] rounded-b-[7px] border-[1.5px] border-t-0 border-dashed",
                  active ? "border-rule/85" : "border-rule/50",
                )}
              />

              <Icon name={entry.icon} className="relative z-10 size-4 flex-none" />
              <span className="relative z-10 truncate">{entry.shortLabel ?? entry.label}</span>
              {count > 0 && (
                <span className="relative z-10 rounded-pill border border-ink bg-rose-strong px-1.5 py-0.5 text-[10px] leading-none font-extrabold text-paper-raised">
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav
      aria-label={`Seções de ${activeTab.label}`}
      className="inline-flex w-full items-center gap-1 rounded-control border-2 border-ink bg-paper-sunken p-1"
    >
      {entries.map((entry) => {
        const active = isActive(pathname, entry.to);
        const count = entry.to === "/revisoes" && dueReviews > 0 ? dueReviews : 0;

        return (
          <Link
            key={entry.to}
            to={entry.to}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-sm px-2 py-1 text-xs font-extrabold whitespace-nowrap no-underline transition",
              active ? "bg-paper-raised text-ink shadow-xs" : "text-ink-muted hover:text-ink",
            )}
          >
            <Icon name={entry.icon} className="size-3.5 flex-none" />
            <span className="truncate">{entry.shortLabel ?? entry.label}</span>
            {count > 0 && (
              <span className="rounded-pill bg-rose-strong px-1.5 py-0.5 text-[10px] leading-none text-paper-raised">
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barra inferior do celular: os mesmos 5 pilares do Códice, com Jogar elevado ao centro e zero "Mais". */
export function CodexDock({ dueReviews }: { dueReviews: number }) {
  const pathname = usePathname();
  const activeTab = codexTabForPath(pathname);
  const timer = useTimerState();
  const running = Boolean(timer?.runningSince);

  // Ordem ergonômica no polegar: Jornada | Atributos | [JOGAR] | Mochila | Guilda
  const dockOrder = [CODEX_TABS[1], CODEX_TABS[2], CODEX_TABS[0], CODEX_TABS[3], CODEX_TABS[4]];

  return (
    <nav
      aria-label="Abas do Códice"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 border-t-[3px] border-ink bg-wood px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      {dockOrder.map((tab) => {
        const active = activeTab.id === tab.id;
        const isPlay = tab.id === "jogar";
        const badge = tab.id === "jornada" && dueReviews > 0 ? dueReviews : 0;

        if (isPlay) {
          return (
            <Link
              key={tab.id}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "-mt-3.5 grid min-h-11 justify-items-center gap-px rounded-control border-2 border-ink py-1 text-[11px] font-extrabold text-paper-raised no-underline shadow-press",
                running ? "bg-rose-strong" : "bg-teal-strong",
              )}
            >
              <Icon name={tab.icon} className="size-5" />
              <span>{tab.label}</span>
            </Link>
          );
        }

        return (
          <Link
            key={tab.id}
            to={tab.to}
            aria-current={active ? "page" : undefined}
            aria-label={badge > 0 ? `${tab.label} (${badge} revisões)` : undefined}
            className={clsx(
              "relative grid min-h-11 justify-items-center gap-px rounded-control border-2 py-1 text-[11px] font-extrabold no-underline",
              active ? "border-ink bg-paper text-ink" : "border-transparent text-paper-raised/90",
            )}
          >
            <Icon name={tab.icon} className="size-5" />
            <span>{tab.label}</span>
            {badge > 0 && (
              <span className="absolute top-0.5 right-1 rounded-full bg-rose-strong px-1 text-[9px] leading-tight font-extrabold text-paper-raised">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
