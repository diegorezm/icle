import { GAME_STAGES, type GameStageId, isGameStageId } from "@icle/ui";
import { platform } from "@platform/index";
import { useSyncExternalStore } from "react";

export type BattleSceneId = GameStageId;
export { GAME_STAGES };

const KEY = "cenario_estudo";
const DEFAULT: GameStageId = "floresta";

function normalizeStage(raw: string | null | undefined): GameStageId {
  if (!raw) return DEFAULT;
  if (raw === "estrada") return "floresta";
  if (raw === "taverna") return "luar";
  if (raw === "chuva") return "ruinas";
  if (raw === "oraculo") return "castelo";
  return isGameStageId(raw) ? raw : DEFAULT;
}

function read(): GameStageId {
  try {
    return normalizeStage(platform.preferences.get(KEY));
  } catch {
    return DEFAULT;
  }
}

let current: GameStageId = read();
const listeners = new Set<() => void>();

export const gameStageStore = {
  get: () => current,
  set(next: GameStageId) {
    if (next === current) return;
    current = next;
    platform.preferences.set(KEY, next);
    for (const listener of listeners) listener();
  },
  cycle() {
    const idx = GAME_STAGES.findIndex((s) => s.id === current);
    const next = GAME_STAGES[(idx + 1) % GAME_STAGES.length].id;
    this.set(next);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useGameStage(): GameStageId {
  return useSyncExternalStore(gameStageStore.subscribe, gameStageStore.get, () => DEFAULT);
}

/** Compatibilidade com código legado que ainda importa `battleSceneStore` / `useBattleScene`. */
export const battleSceneStore = gameStageStore;
export const useBattleScene = useGameStage;
