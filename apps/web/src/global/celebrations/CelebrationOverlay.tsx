import type { Celebration } from "@icle/domain";
import { BottomSheet, Button, Mascot, XpBar } from "@icle/ui";
import { useNavigate } from "@tanstack/react-router";
import { formatNumber } from "../utils/format";
import { celebrationStore, useCelebration } from "./celebrationStore";

const eventText = (event: Celebration): string => {
  switch (event.kind) {
    case "level":
      return event.rankChanged
        ? `Promoção! Agora você é ${event.rank}, nível ${event.level}.`
        : `Subiu para o nível ${event.level}!`;
    case "lap":
      return `Volta ${event.laps} completa. O chefe da volta te espera em Simulados.`;
    case "weekGoal":
      return "Meta da semana batida!";
    case "achievement":
      return `Conquista: ${event.title}`;
  }
};

/**
 * Comemoração curta depois de registrar estudo: mascote comemorando, XP
 * ganho, barra do nível e os marcos do momento. Pode ser fechada na hora.
 */
export function CelebrationOverlay() {
  const moment = useCelebration();
  const navigate = useNavigate();
  const big = moment?.events.some((e) => e.kind !== "weekGoal");

  const close = () => {
    const returnTo = moment?.returnTo;
    if (returnTo) void navigate({ to: returnTo });
    celebrationStore.dismiss();
  };

  return (
    <BottomSheet
      open={Boolean(moment)}
      onOpenChange={(open) => !open && close()}
      title={big ? "Que marco!" : moment?.inGame ? "Fase concluída!" : "Estudo registrado"}
    >
      {moment && (
        <div className="flex flex-col items-center gap-2 text-center">
          <Mascot pose="comemorando" className="w-32 motion-safe:animate-[pop_.6s_ease-out]" />
          {moment.summary && (
            <span className="rounded-pill border-2 border-ink bg-paper-sunken px-3 py-0.5 text-xs font-extrabold text-ink">
              {moment.summary}
            </span>
          )}
          <p className="font-title text-[44px] leading-none">+{formatNumber(moment.xpGained)} XP</p>
          <XpBar
            className="w-full max-w-xs"
            value={moment.level.progress}
            label={`Progresso do nível ${moment.level.level}`}
          />
          <p className="text-sm text-ink-muted">
            {moment.level.rank} · nível {moment.level.level} · faltam{" "}
            {formatNumber(moment.level.nextLevelAt - moment.level.xp)} XP
          </p>
          {moment.events.map((event) => (
            <p key={event.id} className="font-extrabold">
              {eventText(event)}
            </p>
          ))}
          {moment.contractsDone.map((title) => (
            <p key={title} className="font-bold">
              Contrato cumprido: {title.toLowerCase()}
            </p>
          ))}
          <Button className="mt-2 w-full" onClick={close}>
            Seguir a jornada
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}
