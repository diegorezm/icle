import type { IconName } from "@icle/ui";
import { platform } from "@platform/index";
import { useSyncExternalStore } from "react";

export type BattleSceneId = "estrada" | "taverna";

export type BattleSceneOption = {
  id: BattleSceneId | "chuva" | "oraculo";
  name: string;
  tag: string;
  icon: IconName;
  description: string;
  available: boolean;
};

export const BATTLE_SCENES: readonly BattleSceneOption[] = [
  {
    id: "estrada",
    name: "Estrada do Reino",
    tag: "Gratuito",
    icon: "map",
    description: "Colinas verdes, brisa leve e a estrada da volta ao fundo das sessões.",
    available: true,
  },
  {
    id: "taverna",
    name: "Salão da Lareira",
    tag: "Gratuito",
    icon: "flame",
    description: "Ambiente aconchegante em tons de madeira e pergaminho para foco noturno.",
    available: true,
  },
  {
    id: "chuva",
    name: "Biblioteca na Chuva",
    tag: "Em breve",
    icon: "book",
    description: "Cenário temático com chuva calma na janela e trilha instrumental suave.",
    available: false,
  },
  {
    id: "oraculo",
    name: "Torre do Oráculo",
    tag: "Em breve",
    icon: "orb",
    description: "Observatório em tons ameixa e ouro para sessões longas de revisão.",
    available: false,
  },
] as const;

const KEY = "cenario_estudo";
const DEFAULT: BattleSceneId = "estrada";

function read(): BattleSceneId {
  try {
    const raw = platform.preferences.get(KEY);
    return raw === "taverna" ? "taverna" : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

let current: BattleSceneId = read();
const listeners = new Set<() => void>();

export const battleSceneStore = {
  get: () => current,
  set(next: BattleSceneId) {
    if (next === current) return;
    current = next;
    platform.preferences.set(KEY, next);
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useBattleScene(): BattleSceneId {
  return useSyncExternalStore(battleSceneStore.subscribe, battleSceneStore.get, () => DEFAULT);
}
