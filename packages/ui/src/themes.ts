export type MenuThemeId = "bosque" | "amanhecer" | "corujao" | "outono";

export type GameStageId = "floresta" | "luar" | "ruinas" | "castelo";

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
  description: string;
  tileBg: string;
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

export const GAME_STAGES: readonly GameStageOption[] = [
  {
    id: "floresta",
    code: "1-1",
    name: "Floresta da Guilda",
    short: "Floresta",
    tier: "free",
    tag: "Gratuito",
    description: "Pinheiros ao sol, casinhas iluminadas e estrada de pedra pelo vale.",
    tileBg: "#3d5932",
    weather: "day",
    pixel: [
      [34, 29, 44],
      [74, 118, 96],
      [186, 200, 128],
      [250, 244, 214],
    ],
  },
  {
    id: "luar",
    code: "2-1",
    name: "Costa do Luar",
    short: "Luar",
    tier: "free",
    tag: "Gratuito",
    description: "Noite estrelada sobre lago calmo com o contador refletido na água e vaga-lumes.",
    tileBg: "#4d4368",
    weather: "night",
    pixel: [
      [13, 21, 38],
      [38, 66, 108],
      [104, 148, 186],
      [250, 232, 180],
    ],
  },
  {
    id: "ruinas",
    code: "3-1",
    name: "Ruínas na Chuva",
    short: "Chuva",
    tier: "pro",
    tag: "Foco",
    description: "Colunas antigas sob chuva diagonal serena em tons sálvia para foco profundo.",
    tileBg: "#495670",
    weather: "rain",
    pixel: [
      [22, 34, 40],
      [64, 94, 96],
      [138, 168, 160],
      [230, 236, 214],
    ],
  },
  {
    id: "castelo",
    code: "4-1",
    name: "Muralha do Chefe",
    short: "Castelo",
    tier: "store",
    tag: "Épico",
    description: "Eclipse carmesim, muralhas de pedra, tochas acesas e brasas no ar.",
    tileBg: "#6e4652",
    weather: "boss",
    pixel: [
      [30, 12, 20],
      [112, 44, 58],
      [202, 94, 92],
      [252, 222, 154],
    ],
  },
] as const;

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
