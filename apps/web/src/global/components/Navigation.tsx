import { elapsedMs, formatClock } from "@icle/domain";
import { codexTabClass, Icon, type IconName } from "@icle/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import clsx from "clsx";
import type { PlayerView } from "../hooks/usePlayer";
import { useNow, useTimerState } from "../timer/timerStore";
import { formatDuration, formatNumber } from "../utils/format";
import { CODEX_TABS, codexTabForPath, isActive, visibleSubEntries } from "./navEntries";

function usePathname() {
  return useRouterState({ select: (state) => state.location.pathname });
}

/** Cinco abas trapezoidais do Códice no desktop, encaixadas na folha principal. */
export function CodexTabs({ dueReviews }: { dueReviews: number }) {
  const pathname = usePathname();
  const activeTab = codexTabForPath(pathname);
  const timer = useTimerState();
  const running = Boolean(timer?.runningSince);

  return (
    <nav aria-label="Abas do Códice" className="grid grid-cols-5 gap-1.5 px-2">
      {CODEX_TABS.map((tab) => {
        const active = activeTab.id === tab.id;
        const isPlay = tab.id === "jogar";
        const variant = isPlay ? (running ? "live" : "play") : "default";
        const badge = tab.id === "jornada" && dueReviews > 0 ? dueReviews : 0;
        const target = isPlay && timer ? "/estudar" : tab.to;

        return (
          <Link
            key={tab.id}
            to={target}
            aria-current={active ? "page" : undefined}
            className={codexTabClass(active, variant)}
          >
            <Icon name={tab.icon} className="size-4" />
            <span className="truncate">{isPlay && running ? "Estudando" : tab.label}</span>
            {badge > 0 && (
              <span className="rounded-sm bg-rose-strong px-1.5 py-0.5 text-[10px] leading-none font-extrabold text-paper-raised">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barra contextual de sub-telas no topo do Códice (só aparece quando a aba tem > 1 rota). */
export function CodexSubNav({
  dueReviews,
  showMockExams,
}: {
  dueReviews: number;
  showMockExams: boolean;
}) {
  const pathname = usePathname();
  const timer = useTimerState();
  const now = useNow(Boolean(timer?.runningSince));
  if (pathname === "/comecar") return null;

  const activeTab = codexTabForPath(pathname);
  const entries = visibleSubEntries(activeTab, showMockExams);
  if (entries.length <= 1) return null;

  const liveClock = timer ? formatClock(elapsedMs(timer, now)) : null;

  return (
    <nav
      aria-label={`Seções de ${activeTab.label}`}
      className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]"
    >
      {entries.map((entry) => {
        const active = isActive(pathname, entry.to);
        const count = entry.to === "/revisoes" && dueReviews > 0 ? dueReviews : 0;
        const isStudy = entry.to === "/estudar";

        return (
          <Link
            key={entry.to}
            to={entry.to}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "inline-flex min-h-10 flex-none items-center gap-1.5 rounded-control border-2 px-3 py-1 text-xs font-extrabold whitespace-nowrap no-underline transition",
              active
                ? "border-ink bg-maroon text-paper-raised shadow-[0_2px_0_var(--color-ink)]"
                : "border-ink/35 bg-paper-raised text-ink hover:border-ink hover:bg-card-now",
            )}
          >
            <Icon name={entry.icon} className="size-4" />
            <span>{entry.label}</span>
            {isStudy && liveClock && (
              <span
                className={clsx(
                  "rounded-sm px-1.5 py-0.5 text-[10px] leading-none tabular-nums",
                  active ? "bg-gold text-ink" : "bg-rose-strong text-paper-raised",
                )}
              >
                {liveClock}
              </span>
            )}
            {count > 0 && (
              <span
                className={clsx(
                  "rounded-sm px-1.5 py-0.5 text-[10px] leading-none",
                  active ? "bg-gold text-ink" : "bg-rose-strong text-paper-raised",
                )}
              >
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Caixa inferior de narração do Escriba (estilo Dragon Quest VIII), com dados reais da tela ativa. */
export function CodexDialogue({ view, className }: { view: PlayerView; className?: string }) {
  const pathname = usePathname();
  const timer = useTimerState();
  if (pathname === "/comecar") return null;

  const { iconName, text } = buildDialogue(pathname, view, Boolean(timer?.runningSince));

  return (
    <aside
      aria-label="Nota da guilda"
      className={clsx(
        "flex items-center gap-3 rounded-control border-2 border-ink bg-paper-sunken px-3 py-2 shadow-[inset_0_2px_0_color-mix(in_srgb,var(--color-ink)_12%,transparent)]",
        className,
      )}
    >
      <span className="hidden size-8 flex-none place-items-center rounded-full border-2 border-ink bg-paper-raised text-maroon sm:grid">
        <Icon name={iconName} className="size-4" />
      </span>
      <p className="truncate text-xs leading-snug font-bold text-ink sm:text-[13px]" title={text}>
        {text}
      </p>
    </aside>
  );
}

function buildDialogue(
  pathname: string,
  view: PlayerView,
  timerRunning: boolean,
): { iconName: IconName; text: string } {
  const xpLeft = Math.max(0, view.player.nextLevelAt - view.player.xp);
  if (timerRunning && pathname !== "/estudar") {
    return {
      iconName: "sword",
      text: "Cronômetro rodando em segundo plano. Toque no relógio da viga ou na aba Estudando para voltar à batalha.",
    };
  }
  if (isActive(pathname, "/estudar")) {
    return {
      iconName: "sword",
      text: timerRunning
        ? "Foco ativo: seu axolote avança em silêncio. Use Espaço para pausar ou R para registrar ao terminar."
        : "Escolha o bloco ou assunto e toque em Começar. Se usar Pomolotl, a sessão volta pronta para confirmar aqui.",
    };
  }
  if (isActive(pathname, "/revisoes")) {
    return {
      iconName: "scroll",
      text:
        view.dueReviews > 0
          ? `Você tem ${view.dueReviews} ${view.dueReviews === 1 ? "revisão vencida" : "revisões vencidas"} hoje. Cada revisão concluída consolida a memória e rende XP.`
          : "Fila de revisões em dia. Novas revisões nascem automaticamente no primeiro estudo de cada assunto.",
    };
  }
  if (isActive(pathname, "/semana")) {
    const done = view.week ? formatDuration(view.week.minutes) : "0m";
    const target = view.week?.targetMinutes ? formatDuration(view.week.targetMinutes) : "";
    return {
      iconName: "glass",
      text: target
        ? `Semana atual: ${done} de ${target}. Arraste blocos da fila para os dias ou mova sem culpa quando a rotina mudar.`
        : "Organize seus blocos na agenda semanal. Faltou um dia? A jornada espera exatamente onde você parou.",
    };
  }
  if (isActive(pathname, "/jornada")) {
    return {
      iconName: "map",
      text: "O ciclo é a fonte única de o que estudar agora. Cada volta completa soma a sua meta semanal.",
    };
  }
  if (isActive(pathname, "/materias") || isActive(pathname, "/edital")) {
    return {
      iconName: "book",
      text: view.exam
        ? `${view.exam.name}: ${view.examCoverage}% dos assuntos já estudados. Escolha um atributo à esquerda para ver seus assuntos.`
        : "Monte sua campanha para organizar matérias, pesos e assuntos.",
    };
  }
  if (isActive(pathname, "/conquistas")) {
    return {
      iconName: "bag",
      text: `Patente ${view.player.rank} (nível ${view.player.level}). Faltam ${formatNumber(xpLeft)} XP para o nível ${view.player.level + 1}.`,
    };
  }
  if (isActive(pathname, "/oraculo")) {
    return {
      iconName: "orb",
      text: "O Oráculo sugere ajustes de agenda, matérias e revisões — nada é aplicado sem a sua confirmação.",
    };
  }
  if (isActive(pathname, "/simulados")) {
    return {
      iconName: "skull",
      text: "Cada volta termina num Chefe de Simulado. Registrar provas completas mostra sua evolução por matéria.",
    };
  }
  if (isActive(pathname, "/desempenho")) {
    return {
      iconName: "chart",
      text: `Aproveitamento calculado nas últimas 6 semanas. Ofensiva atual: ${view.streak} ${view.streak === 1 ? "semana" : "semanas"}.`,
    };
  }
  if (isActive(pathname, "/conta")) {
    return {
      iconName: "exit",
      text: "Gerencie seu perfil, tokens do Pomolotl, notificações e backup completo em JSON.",
    };
  }
  return {
    iconName: "castle",
    text: view.exam
      ? `${view.exam.name} · ${view.examCoverage}% concluído. ${view.dueReviews > 0 ? `Você tem ${view.dueReviews} ${view.dueReviews === 1 ? "revisão pendente" : "revisões pendentes"} hoje.` : "Toque em Partir no próximo bloco para continuar sua volta."}`
      : "Bem-vindo à guilda! Crie sua primeira campanha para começar a jornada.",
  };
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
        const target = isPlay && timer ? "/estudar" : tab.to;

        if (isPlay) {
          return (
            <Link
              key={tab.id}
              to={target}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "-mt-3.5 grid min-h-11 justify-items-center gap-px rounded-control border-2 border-ink py-1 text-[11px] font-extrabold text-paper-raised no-underline shadow-press",
                running ? "bg-rose-strong" : "bg-teal-strong",
              )}
            >
              <Icon name={tab.icon} className="size-5" />
              <span>{running ? "Foco" : tab.label}</span>
            </Link>
          );
        }

        return (
          <Link
            key={tab.id}
            to={target}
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
