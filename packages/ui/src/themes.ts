import { SCENE_REGISTRY, type SceneIconKind } from "./scenes";

export type MenuThemeId = "bosque" | "amanhecer" | "corujao" | "outono";

/** Built-in stages keep literal autocomplete while allowing any new scene folder auto-discovered in art/scenes/. */
export type GameStageId = "floresta" | "luar" | "ruinas" | "castelo" | (string & {});

export type CosmeticTier = "free" | "progression" | "pro" | "store";

export type RGB = readonly [number, number, number];

export type MenuThemeOption = {
  id: MenuThemeId;
  name: string;
  short: string;
  polarity: "light" | "dark";
  tier: CosmeticTier;
  tag: string;
  description: string;
  dot: readonly [string, string];
};

export type GameStageOption = {
  id: GameStageId;
  code: string;
  name: string;
  short: string;
  tier: CosmeticTier;
  tag: string;
  unlockLevel: number;
  description: string;
  tileBg: string;
  icon: SceneIconKind;
  weather: "day" | "night" | "rain" | "boss";
  pixel: readonly [RGB, RGB, RGB, RGB];
};

export const MENU_THEMES: readonly MenuThemeOption[] = [
  {
    id: "bosque",
    name: "Bosque Ilustrado",
    short: "Bosque",
    polarity: "light",
    tier: "free",
    tag: "Gratuito",
    description: "Papel creme quente, verde-sálvia e tinta café. O clássico alegre da guilda.",
    dot: ["#96ad5d", "#f0e1c2"],
  },
  {
    id: "amanhecer",
    name: "Jardim Rosado",
    short: "Jardim",
    polarity: "light",
    tier: "free",
    tag: "Gratuito",
    description: "Pergaminho rosado suave, pêssego e tinta ameixa inspirados na névoa da manhã.",
    dot: ["#d48286", "#f7e7df"],
  },
  {
    id: "corujao",
    name: "Corujão Noturno",
    short: "Corujão",
    polarity: "dark",
    tier: "free",
    tag: "Gratuito · Escuro",
    description: "Azul-marinho aconchegante com texto marfim e acentos suaves para estudar à noite.",
    dot: ["#22304a", "#72c7cc"],
  },
  {
    id: "outono",
    name: "Taverna de Outono",
    short: "Outono",
    polarity: "light",
    tier: "store",
    tag: "Coleção",
    description: "Pergaminho mel, terracota quente e musgo de taverna em dia frio.",
    dot: ["#cc7a40", "#ebd6b5"],
  },
] as const;

/** Fases/terrenos carregados automaticamente de `packages/ui/art/scenes/<id>/scene.json`. */
export const GAME_STAGES: readonly GameStageOption[] = SCENE_REGISTRY.map((scene) => ({
  id: scene.id as GameStageId,
  code: scene.code,
  name: scene.name,
  short: scene.short,
  tier: scene.tier,
  tag: scene.tag,
  unlockLevel: scene.unlockLevel ?? 1,
  description: scene.description,
  tileBg: scene.tileBg,
  icon: scene.icon,
  weather: scene.weather,
  pixel: scene.preview_palette_4,
}));

export function isMenuThemeId(value: unknown): value is MenuThemeId {
  return MENU_THEMES.some((t) => t.id === value);
}

export function isGameStageId(value: unknown): value is GameStageId {
  return GAME_STAGES.some((s) => s.id === value);
}

export function getGameStage(id: GameStageId): GameStageOption {
  return GAME_STAGES.find((s) => s.id === id) ?? GAME_STAGES[0];
}

export function getMenuTheme(id: MenuThemeId): MenuThemeOption {
  return MENU_THEMES.find((t) => t.id === id) ?? MENU_THEMES[0];
}

export function applyThemeToDocument(themeId: MenuThemeId): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = themeId;
}
