import { GAME_STAGES, gameStageStore, useGameStage } from "@global/game/battleScene";
import { useLayout } from "@global/hooks/useLayout";
import { useScheduleCalendar } from "@global/schedule/useScheduleCalendar";
import { WeekCalendar } from "@global/schedule/WeekCalendar";
import { PendingCompletionsCard } from "@global/timer/PendingCompletionsCard";
import { useTimerState } from "@global/timer/timerStore";
import {
  BottomSheet,
  Button,
  buttonClass,
  FlourishHeading,
  getGameStage,
  Icon,
  Mascot,
  PixelWorldCanvas,
  QuestIcon,
  RpgPointer,
  Sheet,
  StageIcon,
  textLinkClass,
} from "@icle/ui";
import { Link } from "@tanstack/react-router";
import clsx from "clsx";
import { useState } from "react";
import type { RoadCard, useHome } from "../hooks/useHome";
import { CampaignPulseStrip } from "./CampaignPulseStrip";
import { ContractsAndReviews } from "./ContractsAndReviews";
import { WeekOverviewCard } from "./WeekOverviewCard";

/**
 * Início (Menu RPG Colorido):
 * - Esquerda: lista de blocos da Volta (com ícones ilustrados, destaque sálvia e estrelas) + contratos/revisões.
 * - Direita: 4 quadrados coloridos de Fase/Terreno + cartão do bloco selecionado com botão Partir + Mapa da Fase vivo em Bayer 4x4.
 */
export function HomeView({ home }: { home: ReturnType<typeof useHome> }) {
  const { mobile } = useLayout();
  const stageId = useGameStage();
  const stage = getGameStage(stageId);
  const timer = useTimerState();
  const { view } = home;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [skipping, setSkipping] = useState<RoadCard | null>(null);
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<"blocos" | "contratos">("blocos");
  const cal = useScheduleCalendar();

  if (!view)
    return (
      <Sheet title="Bem-vindo à guilda" ribbonSize="lg" headingLevel="h1" className="mx-auto max-w-xl pt-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Mascot pose="dormindo" idle className="w-40" />
          <p>Sua jornada começa com uma campanha de estudo. Leva menos de um minuto.</p>
          <Link to="/comecar" className={buttonClass()}>
            Começar
          </Link>
          <button type="button" onClick={home.useExample} className={`${textLinkClass} text-sm`}>
            Só quero explorar um exemplo
          </button>
        </div>
      </Sheet>
    );

  const currentCard =
    view.cards.find((c) => c.key === selectedKey) ??
    view.cards.find((c) => c.state === "now") ??
    view.cards[0];

  const openAgenda = (date?: string) => {
    if (date) cal.setSelectedDay(date);
    setAgendaOpen(true);
  };

  const launchCard = (card: RoadCard | undefined) => {
    if (!card) return;
    if (card.state === "boss") {
      home.openMockExams();
      return;
    }
    if (card.cycleItemId) {
      home.start(card.cycleItemId);
    }
  };

  const questList = (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border-[2.5px] border-ink bg-paper-raised">
      <div className="divide-y-2 divide-ink/20 overflow-y-auto overscroll-contain">
        {view.cards.map((card) => {
          const selected = card.key === currentCard?.key;
          const isBoss = card.state === "boss";
          const isNow = card.state === "now";
          const isDone = card.state === "done";
          return (
            <button
              key={card.key}
              type="button"
              data-rpg-stagger
              onClick={() => setSelectedKey(card.key)}
              className={clsx(
                "flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left transition-colors",
                selected
                  ? "bg-[var(--color-row-active)] text-ink"
                  : "bg-transparent text-ink hover:bg-card-now/70",
              )}
            >
              <QuestIcon index={card.subjectIndex} boss={isBoss} className="size-8 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-extrabold sm:text-[15px]">
                    {card.numeral} · {card.subject}
                  </span>
                  {isDone && (
                    <span className="rounded-sm bg-ink/12 px-1.5 py-0.5 text-[10px] leading-none font-extrabold">
                      Feito ✓
                    </span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-xs opacity-85">
                  {card.topic ?? (isBoss ? "Simulado da volta" : "Próximo assunto sugerido")}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-0.5">
                {(isNow || isBoss) && (
                  <span className="text-sm leading-none text-gold" aria-hidden="true">
                    ✦
                  </span>
                )}
                {card.minutes && (
                  <span className="font-mono text-[11px] font-extrabold opacity-80">{card.minutes}m</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const stageSelector = (
    <div className="grid grid-cols-4 gap-2.5" role="radiogroup" aria-label="Fases e terrenos">
      {GAME_STAGES.map((option) => {
        const selected = option.id === stageId;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => gameStageStore.set(option.id)}
            className="flex cursor-pointer flex-col items-center gap-1"
          >
            <div
              className={clsx(
                "relative flex aspect-square w-full items-center justify-center rounded-[12px] border-[2.5px] border-ink shadow-[inset_0_0_0_2px_rgba(255,255,255,0.22),0_3px_0_rgba(0,0,0,0.22)] transition-transform hover:-translate-y-0.5",
                selected && "ring-2 ring-gold ring-offset-2 ring-offset-paper",
              )}
              style={{ backgroundColor: option.tileBg }}
            >
              <StageIcon stageId={option.id} className="size-9 sm:size-10" />
              {selected && <RpgPointer className="absolute top-1/2 -left-2.5 -translate-y-1/2" />}
            </div>
            <span
              className={clsx(
                "text-xs leading-tight font-extrabold",
                selected ? "text-ink underline decoration-2" : "text-ink-muted",
              )}
            >
              {option.short}
            </span>
          </button>
        );
      })}
    </div>
  );

  const isActiveTimerCard = Boolean(
    timer && currentCard && currentCard.state !== "boss" && (!currentCard.cycleItemId || timer.cycleItemId === currentCard.cycleItemId),
  );
  const cardNote = currentCard?.topicNote || currentCard?.subjectNote;

  const detailCard = currentCard && (
    <div className="rounded-[12px] border-[2.5px] border-ink bg-paper-raised p-3.5 shadow-[0_3px_0_color-mix(in_srgb,var(--color-ink)_18%,transparent)]">
      <div className="flex items-start gap-3">
        <QuestIcon index={currentCard.subjectIndex} boss={currentCard.state === "boss"} className="size-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="truncate text-base font-extrabold text-ink">
              {currentCard.state === "boss"
                ? "Chefe do Simulado"
                : `Bloco ${currentCard.numeral} · ${currentCard.subject}`}
            </h3>
            {currentCard.xp && (
              <span className="shrink-0 font-mono text-xs font-extrabold text-teal-strong">
                +{currentCard.xp} XP
              </span>
            )}
          </div>
          <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
            {currentCard.topic ?? "Assunto sugerido automaticamente pelo ciclo."}
          </p>
        </div>
      </div>

      {cardNote && (
        <div className="mt-2.5 max-h-20 overflow-y-auto rounded-control border border-dashed border-rule bg-paper-sunken/75 px-2.5 py-1.5 text-xs text-ink">
          <div className="mb-0.5 flex items-center gap-1 text-[10px] font-extrabold tracking-wide text-ink-muted uppercase">
            <Icon name="scroll" className="size-3 text-teal-strong" />
            <span>{currentCard.topicNote ? "Anotações do assunto" : "Anotações da matéria"}</span>
          </div>
          <p className="whitespace-pre-wrap leading-snug">{cardNote}</p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dotted border-ink/30 pt-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          {currentCard.minutes && <span>Meta: {currentCard.minutes}m</span>}
          {currentCard.state === "next" && currentCard.cycleItemId && (
            <button
              type="button"
              onClick={() => setSkipping(currentCard)}
              className="cursor-pointer text-xs font-bold text-ink-muted underline hover:text-ink"
            >
              Pular para cá
            </button>
          )}
          {home.canOpenPomolotl && currentCard.state !== "boss" && (
            <button
              type="button"
              onClick={() => home.openInPomolotl(currentCard)}
              className="cursor-pointer text-xs font-bold text-teal-strong underline hover:text-ink"
            >
              Pomolotl
            </button>
          )}
        </div>

        <Button onClick={() => (isActiveTimerCard ? home.resumeStudy() : launchCard(currentCard))}>
          {currentCard.state === "boss"
            ? "Enfrentar chefe"
            : isActiveTimerCard
              ? "Voltar ao estudo"
              : "Partir"}
        </Button>
      </div>
    </div>
  );

  const areaMapCard = (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5">
      <FlourishHeading title="Mapa da Fase" as="h3" />
      <button
        type="button"
        onClick={() => (timer ? home.resumeStudy() : launchCard(currentCard))}
        title={timer ? "Clique para voltar para a sessão em andamento" : "Clique para abrir a fase e estudar"}
        className="group relative min-h-[110px] w-full flex-1 cursor-pointer overflow-hidden rounded-[12px] border-[2.5px] border-ink bg-wall text-left"
      >
        <PixelWorldCanvas stageId={stageId} playing={false} skin={view.skin} hat={view.hat} />
        <div className="absolute right-2.5 bottom-2 left-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="rounded-sm bg-[#14100e]/82 px-2 py-0.5 font-extrabold text-[#faf2dc]">
            {stage.code} · {stage.name}
          </span>
          <span className="rounded-sm border border-[#2c221b] bg-[#eab949] px-2.5 py-0.5 font-extrabold text-[#2c221b] transition-transform group-hover:scale-105">
            {timer ? "Voltar à fase ▶" : "Entrar na fase ▶"}
          </span>
        </div>
      </button>
    </div>
  );

  return (
    <div className={mobile ? "flex flex-col gap-4" : "flex h-full min-h-0 flex-col gap-2.5"}>
      <PendingCompletionsCard />

      {mobile ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <FlourishHeading title={`Volta ${view.lap}`} as="h1" />
            <span className="rounded-chip border-2 border-ink bg-gold px-2 py-0.5 text-xs font-extrabold text-ink">
              Bloco {view.position} de {view.blocks}
            </span>
          </div>
          {detailCard}
          {stageSelector}
          {areaMapCard}
          {questList}
          <Sheet className="pt-3.5">
            <WeekOverviewCard view={view} mobile onExpand={openAgenda} onAutoFill={home.autoFillWeek} />
          </Sheet>
          <Sheet className="pt-3.5">
            <ContractsAndReviews view={view} onReview={home.review} />
          </Sheet>
          <CampaignPulseStrip view={view} />
        </div>
      ) : (
        <>
          <div className="relative grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden">
            {/* Divisor vertical de páginas do Menu RPG */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-2 left-1/2 w-[2px] -translate-x-1/2 bg-ink/28"
            />

            {/* Coluna Esquerda: Jornada / Blocos da Volta + alternador rápido para Contratos & Semana */}
            <div className="col-span-6 flex min-h-0 flex-col gap-2.5 pr-1">
              <div className="flex flex-none flex-wrap items-center justify-between gap-2">
                <FlourishHeading title={`Volta ${view.lap} · Jornada`} as="h1" />
                <span className="rounded-chip border-2 border-ink bg-gold px-2.5 py-0.5 text-xs font-extrabold text-ink">
                  Bloco {view.position} de {view.blocks}
                </span>
              </div>

              <div className="flex flex-none items-center justify-between gap-2">
                <div className="inline-flex rounded-control border-2 border-ink bg-paper-sunken p-0.5 text-xs font-extrabold">
                  <button
                    type="button"
                    onClick={() => setLeftTab("blocos")}
                    className={clsx(
                      "cursor-pointer rounded-sm px-2.5 py-1 transition-colors",
                      leftTab === "blocos" ? "bg-paper-raised text-ink shadow-xs" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    Blocos ({view.cards.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeftTab("contratos")}
                    className={clsx(
                      "cursor-pointer rounded-sm px-2.5 py-1 transition-colors",
                      leftTab === "contratos" ? "bg-paper-raised text-ink shadow-xs" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    Contratos & Revisões
                    {view.dueCount > 0 ? ` (${view.dueCount})` : ""}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => openAgenda()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-control border-2 border-ink bg-paper-raised px-2.5 py-1 text-xs font-extrabold text-ink transition hover:bg-card-now"
                >
                  <Icon name="glass" className="size-3.5 text-teal-strong" />
                  <span>
                    Semana {view.week.studied}/{view.week.target}
                  </span>
                </button>
              </div>

              {leftTab === "blocos" ? (
                questList
              ) : (
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain rounded-[12px] border-[2.5px] border-ink bg-paper-raised p-3.5">
                  <ContractsAndReviews view={view} onReview={home.review} />
                  <div className="border-t-2 border-dotted border-ink/25 pt-3">
                    <WeekOverviewCard view={view} mobile={false} onExpand={openAgenda} onAutoFill={home.autoFillWeek} />
                  </div>
                </div>
              )}
            </div>

            {/* Coluna Direita: 4 Quadrados de Fase + Cartão Detalhe + Mapa da Fase Bayer 4x4 */}
            <div className="col-span-6 flex min-h-0 flex-col gap-3 pl-1">
              <FlourishHeading title="Fases & Terrenos" as="h2" />
              {stageSelector}
              {detailCard}
              {areaMapCard}
            </div>
          </div>

          <div className="flex-none">
            <CampaignPulseStrip view={view} />
          </div>
        </>
      )}

      <BottomSheet
        open={agendaOpen}
        onOpenChange={setAgendaOpen}
        title="Agenda da Semana"
        description="Arraste blocos da fila ou clique em qualquer horário vazio. Sem culpa se precisar mover."
        wide
      >
        <WeekCalendar cal={cal} onStartStudy={() => setAgendaOpen(false)} />
      </BottomSheet>

      <BottomSheet
        open={Boolean(skipping)}
        onOpenChange={(open) => !open && setSkipping(null)}
        title="Pular para cá?"
        description="Você pode pular os blocos do meio e seguir daqui sem perder nada."
      >
        {skipping?.cycleItemId && (
          <div className="flex gap-2">
            <Button variant="quiet" className="flex-1" onClick={() => setSkipping(null)}>
              Ficar
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                home.skipTo(skipping.cycleItemId!);
                setSelectedKey(null);
                setSkipping(null);
              }}
            >
              Pular
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
