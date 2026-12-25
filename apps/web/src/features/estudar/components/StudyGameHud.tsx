import { gameStageStore, useGameStage } from "@global/game/battleScene";
import { BottomSheet, Button, getGameStage, PixelHeroFace, toRoman } from "@icle/ui";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { Study } from "../hooks/useStudy";
import { RegisterForm } from "./RegisterForm";
import { StudySetupPanel } from "./StudySetupPanel";

/**
 * HUD minimalista nos cantos durante o Modo Jogo em tela cheia (95% mundo pixel art vivo).
 * O contador em si fica integrado na cena Bayer 4x4 ao fundo.
 */
export function StudyGameHud({ study }: { study: Study }) {
  const navigate = useNavigate();
  const stageId = useGameStage();
  const stage = getGameStage(stageId);
  const [setupOpen, setSetupOpen] = useState(false);

  const plannedMs = (study.plannedMinutes ?? 0) * 60_000;
  const ratio = plannedMs > 0 ? Math.min(1, study.elapsedMs / plannedMs) : study.running ? 0.5 : 0.18;
  const gemPercent = Math.max(12, Math.round(ratio * 100));
  const numeral = study.blockNumeral > 0 ? toRoman(study.blockNumeral) : "★";

  const studyRef = useRef(study);
  useEffect(() => {
    studyRef.current = study;
  });

  useEffect(() => {
    if (setupOpen || study.registering) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(target.tagName)) return;
      if (event.key === "Escape" || event.key === "m" || event.key === "M") {
        event.preventDefault();
        void navigate({ to: "/" });
      } else if (event.key === "p" || event.key === "P") {
        event.preventDefault();
        if (studyRef.current.running) studyRef.current.pause();
        else studyRef.current.resume();
      } else if (event.key === "t" || event.key === "T") {
        event.preventDefault();
        gameStageStore.cycle();
      } else if (event.key === "a" || event.key === "A") {
        event.preventDefault();
        setSetupOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setupOpen, study.registering, navigate]);

  const togglePlay = () => {
    if (study.running) study.pause();
    else study.resume();
  };

  return (
    <>
      <div className="pointer-events-none flex h-full w-full flex-col justify-between p-4 sm:p-5">
        {/* Topo: Emblema + 2 medidores diagonais (esq) | 4 botões quadrados com tecla (dir) */}
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            title="Ver roteiro, anotações e ajustes da sessão (A)"
            aria-label="Ver roteiro, anotações e ajustes da sessão"
            className="pointer-events-auto group flex cursor-pointer items-center gap-2 text-left"
          >
            <div className="relative flex size-12 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#faf4d6] bg-[#16141d] shadow-[0_3px_0_rgba(0,0,0,0.55)] transition-transform group-hover:-translate-y-0.5">
              <PixelHeroFace stageId={stageId} skin={study.playerSkin} hat={study.playerHat} className="h-7 w-9" />
              <span className="absolute -right-1.5 -bottom-1.5 rounded border-2 border-[#241912] bg-[#eab949] px-1.5 py-0.5 font-mono text-[10px] leading-none font-black text-[#241912]">
                {numeral}
              </span>
            </div>

            <div className="-ml-0.5 flex items-center gap-1.5">
              <div
                title={plannedMs > 0 ? `Progresso do bloco: ${Math.round(ratio * 100)}%` : "Estudo livre"}
                className="relative flex h-10 w-6 -skew-x-12 flex-col justify-end overflow-hidden rounded-sm border-[2.5px] border-[#faf4d6] bg-[#100e14]/82 shadow-[2px_3px_0_rgba(0,0,0,0.5)]"
              >
                <div
                  className="w-full bg-[#6cc9d6] transition-[height] duration-300"
                  style={{ height: `${gemPercent}%` }}
                />
              </div>
              <div
                title={`+${study.preview} XP previstos`}
                className="relative flex h-10 w-6 -skew-x-12 flex-col justify-end overflow-hidden rounded-sm border-[2.5px] border-[#faf4d6] bg-[#100e14]/82 shadow-[2px_3px_0_rgba(0,0,0,0.5)]"
              >
                <div className="w-full bg-[#a8cc62]" style={{ height: study.running ? "78%" : "42%" }} />
              </div>
            </div>

            <div className="ml-1 hidden font-bold text-[#faf4d6] opacity-80 drop-shadow-[0_2px_0_rgba(0,0,0,0.9)] transition-opacity group-hover:opacity-100 sm:block">
              <div className="max-w-[240px] truncate text-xs leading-tight">
                {study.subject?.name ?? "Estudo livre"}
                {study.topic ? ` · ${study.topic}` : ""}
              </div>
              <div className="font-mono text-[11px] leading-tight opacity-85">
                {stage.code} {stage.short} · Roteiro e notas [A]
              </div>
            </div>
          </button>

          {/* 4 quadradinhos de comando com tecla no canto */}
          <div className="pointer-events-auto flex items-center gap-2 font-mono">
            <button
              type="button"
              onClick={togglePlay}
              title={study.running ? "Pausar (P ou Espaço)" : "Continuar (P ou Espaço)"}
              aria-label={study.running ? "Pausar" : "Continuar"}
              className="relative flex size-11 cursor-pointer items-center justify-center rounded-md border-2 border-[#faf4d6] bg-[#121016]/85 text-[#faf4d6] shadow-[2px_3px_0_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            >
              {study.running ? (
                <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
                  <rect x="3" y="2" width="3.5" height="12" rx="0.5" />
                  <rect x="9.5" y="2" width="3.5" height="12" rx="0.5" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
                  <polygon points="4,2 14,8 4,14" />
                </svg>
              )}
              <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full border border-[#121016] bg-[#faf4d6] text-[9px] font-black text-[#121016]">
                P
              </span>
            </button>

            <button
              type="button"
              onClick={() => gameStageStore.cycle()}
              title={`Trocar terreno (${stage.name}) · Tecla T`}
              aria-label="Trocar terreno"
              className="relative flex size-11 cursor-pointer items-center justify-center rounded-md border-2 border-[#faf4d6] bg-[#121016]/85 text-[#faf4d6] shadow-[2px_3px_0_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M2 12 L6 5 L9 9 L11 6 L14 12 Z" strokeLinejoin="round" />
              </svg>
              <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full border border-[#121016] bg-[#faf4d6] text-[9px] font-black text-[#121016]">
                T
              </span>
            </button>

            <button
              type="button"
              onClick={study.openRegister}
              title="Concluir e registrar sessão (R)"
              aria-label="Registrar"
              className="relative flex size-11 cursor-pointer items-center justify-center rounded-md border-2 border-[#faf4d6] bg-[#3f6b36]/92 text-[#faf4d6] shadow-[2px_3px_0_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 8.5 L6.5 12 L13 4.5" />
              </svg>
              <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full border border-[#241912] bg-[#eab949] text-[9px] font-black text-[#241912]">
                ✓
              </span>
            </button>

            <button
              type="button"
              onClick={() => void navigate({ to: "/" })}
              title="Abrir Menu RPG (ESC ou M)"
              aria-label="Abrir Menu"
              className="relative flex size-11 cursor-pointer items-center justify-center rounded-md border-2 border-[#faf4d6] bg-[#121016]/85 text-[#faf4d6] shadow-[2px_3px_0_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M2.5 4.5 H13.5 M2.5 8 H13.5 M2.5 11.5 H13.5" />
              </svg>
              <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full border border-[#121016] bg-[#faf4d6] text-[9px] font-black text-[#121016]">
                M
              </span>
            </button>
          </div>
        </div>

        {/* Base limpa: exibe aviso discreto apenas quando pausado ou em pausa Pomodoro */}
        <div className="flex flex-col items-center gap-2 pb-4">
          {study.pomodoroStatus?.onBreak && (
            <div className="pointer-events-auto flex items-center gap-3 rounded-lg border-2 border-[#faf4d6] bg-[#121016]/88 px-4 py-2 text-xs font-extrabold text-[#faf4d6]">
              <span>{study.pomodoroStatus.label}</span>
              <button
                type="button"
                onClick={study.resume}
                className="cursor-pointer rounded bg-[#eab949] px-2.5 py-1 text-[#241912]"
              >
                Retomar
              </button>
            </div>
          )}

          {study.pomodoroStatus && !study.pomodoroStatus.onBreak && study.pomodoroStatus.suggestBreak && (
            <div className="pointer-events-auto flex items-center gap-3 rounded-lg border-2 border-[#faf4d6] bg-[#121016]/88 px-4 py-2 text-xs font-extrabold text-[#faf4d6]">
              <span>Bloco Pomodoro completo!</span>
              <button
                type="button"
                onClick={study.startBreak}
                className="cursor-pointer rounded bg-[#eab949] px-2.5 py-1 text-[#241912]"
              >
                Pausa {study.breakMinutes}m
              </button>
            </div>
          )}

          {!study.running && !study.pomodoroStatus?.onBreak && !study.registering && (
            <button
              type="button"
              onClick={study.resume}
              className="pointer-events-auto cursor-pointer rounded-lg border-2 border-[#faf4d6] bg-[#121016]/85 px-4 py-1.5 font-mono text-xs font-extrabold tracking-widest text-[#faf4d6] uppercase"
            >
              Pausado · Toque ou aperte P para continuar
            </button>
          )}
        </div>
      </div>

      {/* Menu compacto de registro dentro do próprio jogo */}
      <BottomSheet
        open={study.registering}
        onOpenChange={study.setRegistering}
        title="Registrar sessão"
        description={
          study.subject
            ? `${study.subject.name}${study.topic ? ` · ${study.topic}` : ""} · ${study.clock}`
            : study.clock
        }
      >
        <RegisterForm study={study} onCancel={() => study.setRegistering(false)} />
      </BottomSheet>

      {/* Gaveta lateral discreta para roteiro, anotações e ajustes durante o estudo */}
      <BottomSheet
        open={setupOpen}
        onOpenChange={setSetupOpen}
        side
        title="Roteiro e sessão"
        description={study.subject ? `${study.subject.name} · ${study.clock}` : study.clock}
      >
        <div className="flex flex-col gap-4">
          <StudySetupPanel study={study} guideDefaultOpen />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
            {!study.confirmingDiscard ? (
              <Button variant="quiet" className="text-rose-strong" onClick={() => study.setConfirmingDiscard(true)}>
                Descartar cronômetro
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="quiet" onClick={() => study.setConfirmingDiscard(false)}>
                  Manter
                </Button>
                <Button
                  variant="quiet"
                  className="text-rose-strong"
                  onClick={() => {
                    study.discard();
                    setSetupOpen(false);
                  }}
                >
                  Confirmar descarte
                </Button>
              </div>
            )}
            <Button
              onClick={() => {
                setSetupOpen(false);
                study.openRegister();
              }}
            >
              Registrar agora
            </Button>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
