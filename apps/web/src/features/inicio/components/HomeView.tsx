import { useLayout } from "@global/hooks/useLayout";
import { useScheduleCalendar } from "@global/schedule/useScheduleCalendar";
import { WeekCalendar } from "@global/schedule/WeekCalendar";
import { PendingCompletionsCard } from "@global/timer/PendingCompletionsCard";
import { BottomSheet, Button, buttonClass, Mascot, Sheet, textLinkClass } from "@icle/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { RoadCard, useHome } from "../hooks/useHome";
import { CampaignPulseStrip } from "./CampaignPulseStrip";
import { ContractsAndReviews } from "./ContractsAndReviews";
import { MissionPoster } from "./MissionPoster";
import { RoadDiorama } from "./RoadDiorama";
import { WeekOverviewCard } from "./WeekOverviewCard";

/**
 * Início (Dashboard 5A): Estrada do Reino ilustrada no topo + duas folhas
 * niveladas no desktop (Missão/Contratos/Revisões à esquerda e Resumo da Semana
 * de altura travada à direita) + modal/sheet da Agenda Completa.
 */
export function HomeView({ home }: { home: ReturnType<typeof useHome> }) {
  const { mobile } = useLayout();
  const { view } = home;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [skipping, setSkipping] = useState<RoadCard | null>(null);
  const [agendaOpen, setAgendaOpen] = useState(false);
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

  const missionSection = currentCard ? (
    <MissionPoster
      card={currentCard}
      usesMockExams={view.usesMockExams}
      canOpenPomolotl={home.canOpenPomolotl}
      onStart={home.start}
      onSkip={(cycleItemId) => {
        const target = view.cards.find((c) => c.cycleItemId === cycleItemId);
        if (target) setSkipping(target);
      }}
      onOpenMockExams={home.openMockExams}
      onOpenPomolotl={home.openInPomolotl}
    />
  ) : null;

  return (
    <div className={mobile ? "flex flex-col gap-3.5" : "flex h-full min-h-0 flex-col gap-3"}>
      <PendingCompletionsCard />

      {view.cards.length > 0 && (
        <div className="flex-none">
          <RoadDiorama
            view={view}
            mobile={mobile}
            selectedKey={currentCard?.key ?? ""}
            onSelect={(card) => setSelectedKey(card.key)}
          />
        </div>
      )}

      {mobile ? (
        <div className="flex flex-col gap-3.5">
          {missionSection && <Sheet className="pt-4">{missionSection}</Sheet>}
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
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)] items-stretch gap-3.5">
            <Sheet className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain pt-3.5">
              {missionSection}
              <ContractsAndReviews view={view} onReview={home.review} />
            </Sheet>
            <Sheet className="flex h-full min-h-0 flex-col overflow-y-auto overscroll-contain pt-3.5">
              <WeekOverviewCard view={view} mobile={false} onExpand={openAgenda} onAutoFill={home.autoFillWeek} />
            </Sheet>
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
