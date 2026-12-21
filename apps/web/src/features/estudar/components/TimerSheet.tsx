import { POMODORO_PRESETS } from "@global/timer/timerPrefs";
import { Badge, Button, Crest, Icon, Notice, Sheet, toRoman } from "@icle/ui";
import clsx from "clsx";
import { useState } from "react";
import type { Study } from "../hooks/useStudy";
import { StudySetupPanel } from "./StudySetupPanel";

/**
 * Folha do cronômetro. No desktop (`compactDesktop`), exibe foco total no relógio
 * e ações principais para caber sem rolagem ao lado do painel de Preparo/Registro.
 */
export function TimerSheet({ study, compactDesktop = false }: { study: Study; compactDesktop?: boolean }) {
  const [showSetup, setShowSetup] = useState(false);
  const [sentToPomolotl, setSentToPomolotl] = useState(false);

  const title = study.blockNumeral
    ? `Bloco ${toRoman(study.blockNumeral)} · ${study.subject?.name ?? ""}`
    : study.active?.type === "Revisão"
      ? "Revisão"
      : "Estudo livre";

  const setupVisible = !compactDesktop && (!study.started || showSetup);
  const pomodoroLabel = POMODORO_PRESETS[study.prefs.pomodoro].label;
  const soundLabel = study.prefs.sound ? "Som ligado" : "Som mudo";

  return (
    <Sheet
      title={title}
      headingLevel="h1"
      className={compactDesktop ? "flex h-full min-h-0 flex-col justify-between pt-7" : undefined}
    >
      <div
        className={clsx(
          "flex flex-col items-center text-center",
          compactDesktop ? "my-auto gap-3" : "gap-4",
        )}
      >
        {study.subject && (
          <div className="flex w-full items-center justify-center gap-3 text-left">
            <Crest name={study.subject.name} index={study.subjectIndex} size={compactDesktop ? 36 : 44} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <b className="font-extrabold text-ink">{study.subject.name}</b>
                {study.active?.type && <Badge>{study.active.type}</Badge>}
              </div>
              <div className="truncate text-sm text-ink-muted">{study.topic ?? "Escolha um assunto"}</div>
            </div>
          </div>
        )}

        <div>
          <div
            className={clsx("font-title leading-[.9]", compactDesktop ? "text-[66px]" : "text-[82px]")}
            role="timer"
            aria-live="off"
          >
            {study.clock}
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            {study.plannedMinutes ? `de ${study.plannedMinutes} min planejados` : "sem tempo planejado"}
            {study.pomodoroStatus && !study.pomodoroStatus.onBreak ? ` · ${study.pomodoroStatus.label}` : ""}
          </p>
        </div>

        {study.pomodoroStatus?.onBreak && (
          <Notice>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span>{study.pomodoroStatus.label}</span>
              <Button variant="quiet" onClick={study.resume}>
                Retomar estudo
              </Button>
            </div>
          </Notice>
        )}

        {study.pomodoroStatus && !study.pomodoroStatus.onBreak && study.pomodoroStatus.suggestBreak && (
          <Notice>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span>Bloco de foco completo!</span>
              <Button variant="gold" onClick={study.startBreak}>
                Pausar {study.breakMinutes} min
              </Button>
            </div>
          </Notice>
        )}

        <div className="flex flex-col items-center gap-1">
          <div className="flex flex-wrap justify-center gap-2">
            {!study.started && (
              <Button onClick={study.start}>
                <span className="flex items-center gap-1.5">
                  <Icon name="play" className="size-4" /> Começar
                </span>
              </Button>
            )}
            {study.started && study.running && (
              <Button variant="quiet" onClick={study.pause}>
                <span className="flex items-center gap-1.5">
                  <Icon name="pause" className="size-4" /> Pausar
                </span>
              </Button>
            )}
            {study.started && !study.running && (
              <Button variant="quiet" onClick={study.resume}>
                <span className="flex items-center gap-1.5">
                  <Icon name="play" className="size-4" /> Continuar
                </span>
              </Button>
            )}
            {study.started && study.breakMinutes > 0 && !study.pomodoroStatus?.onBreak && (
              <Button variant="quiet" onClick={study.startBreak}>
                Pausa ({study.breakMinutes} min)
              </Button>
            )}
            <Button variant={study.started ? "primary" : "quiet"} onClick={study.openRegister}>
              Registrar
            </Button>
          </div>

          {study.canOpenPomolotl && (
            <button
              type="button"
              onClick={() => {
                study.openInPomolotl();
                setSentToPomolotl(true);
                window.setTimeout(() => setSentToPomolotl(false), 2500);
              }}
              className="inline-flex min-h-9 items-center gap-1.5 px-2 text-xs font-extrabold text-teal-strong underline hover:text-ink"
            >
              <Icon name="glass" className="size-3.5" />
              {sentToPomolotl ? "Enviado para o Pomolotl" : "Abrir no Pomolotl"}
            </button>
          )}
        </div>

        {!compactDesktop && study.started && (
          <div className="flex w-full items-center justify-between gap-2 border-t-[1.5px] border-dashed border-rule pt-3 text-left text-xs text-ink-muted">
            <span className="truncate">
              {study.active?.type} · Pomodoro: {pomodoroLabel} · {soundLabel}
            </span>
            <button
              type="button"
              onClick={() => setShowSetup((v) => !v)}
              aria-expanded={showSetup}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 font-extrabold text-ink underline"
            >
              <span>{showSetup ? "Ocultar ajustes" : "Ajustar sessão"}</span>
              <Icon name="caret" className={clsx("size-3.5 transition-transform", showSetup && "rotate-180")} />
            </button>
          </div>
        )}

        {setupVisible && (
          <div className="w-full border-t-[1.5px] border-dashed border-rule pt-3">
            <StudySetupPanel study={study} />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-ink-muted">
          <span className="hidden sm:inline">Atalhos: Espaço (pausar/continuar) · R (registrar)</span>
          {study.blockNumeral > 0 && !study.started && (
            <button type="button" onClick={study.goFree} className="min-h-8 text-xs font-bold underline hover:text-ink">
              Estudar outra coisa
            </button>
          )}
          {study.started && !study.confirmingDiscard && (
            <button
              type="button"
              onClick={() => study.setConfirmingDiscard(true)}
              className="min-h-8 text-xs font-bold underline hover:text-ink"
            >
              Descartar o cronômetro
            </button>
          )}
          {study.started && study.confirmingDiscard && (
            <span className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-bold text-ink">Descartar o tempo medido?</span>
              <Button variant="quiet" onClick={() => study.setConfirmingDiscard(false)}>
                Manter
              </Button>
              <Button variant="quiet" className="text-rose-strong" onClick={study.discard}>
                Descartar
              </Button>
            </span>
          )}
        </div>
      </div>
    </Sheet>
  );
}
