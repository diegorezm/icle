import { platform } from "@platform/index";
import { useSyncExternalStore } from "react";

export type PomodoroMode = "off" | "25-5" | "50-10";

export const POMODORO_PRESETS: Record<PomodoroMode, { label: string; workMinutes: number; breakMinutes: number }> = {
  off: { label: "Livre", workMinutes: 0, breakMinutes: 0 },
  "25-5": { label: "25/5", workMinutes: 25, breakMinutes: 5 },
  "50-10": { label: "50/10", workMinutes: 50, breakMinutes: 10 },
};

export type TimerPrefs = {
  sound: boolean;
  pomodoro: PomodoroMode;
};

const KEY = "cronometro_prefs";
const DEFAULT: TimerPrefs = { sound: true, pomodoro: "off" };

function read(): TimerPrefs {
  try {
    const raw = platform.preferences.get(KEY);
    if (!raw) return DEFAULT;
    const parsed = JSON.parse(raw) as Partial<TimerPrefs>;
    return {
      sound: typeof parsed.sound === "boolean" ? parsed.sound : DEFAULT.sound,
      pomodoro:
        parsed.pomodoro === "25-5" || parsed.pomodoro === "50-10" || parsed.pomodoro === "off"
          ? parsed.pomodoro
          : DEFAULT.pomodoro,
    };
  } catch {
    return DEFAULT;
  }
}

let current: TimerPrefs = read();
const listeners = new Set<() => void>();

export const timerPrefs = {
  get: () => current,
  set(patch: Partial<TimerPrefs>) {
    current = { ...current, ...patch };
    platform.preferences.set(KEY, JSON.stringify(current));
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useTimerPrefs(): TimerPrefs {
  return useSyncExternalStore(timerPrefs.subscribe, timerPrefs.get, () => DEFAULT);
}

/** Sino suave em duas notas via Web Audio API, sem arquivos externos. */
export function playChime() {
  if (typeof window === "undefined") return;
  const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.16;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
    setTimeout(() => void ctx.close(), 1200);
  } catch {
    // Áudio bloqueado pelo navegador antes de interação ou indisponível.
  }
}
