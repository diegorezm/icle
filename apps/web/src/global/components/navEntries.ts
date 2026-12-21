import type { IconName } from "@icle/ui";

export type NavPath =
  | "/"
  | "/jornada"
  | "/estudar"
  | "/revisoes"
  | "/semana"
  | "/simulados"
  | "/materias"
  | "/desempenho"
  | "/conquistas"
  | "/oraculo"
  | "/conta";

export type CodexTabId = "jogar" | "jornada" | "atributos" | "mochila" | "guilda";

export type NavEntry = {
  to: NavPath;
  label: string;
  icon: IconName;
  /** Exibida só quando a campanha ativa usa simulados. */
  requiresMockExams?: boolean;
};

export type CodexTab = {
  id: CodexTabId;
  label: string;
  icon: IconName;
  /** Destino padrão ao tocar na aba. */
  to: NavPath;
  /** Sub-telas agrupadas nesta aba do Códice. */
  entries: NavEntry[];
};

/** As cinco abas fixas do Códice da Guilda (idênticas no desktop e no celular). */
export const CODEX_TABS: readonly CodexTab[] = [
  {
    id: "jogar",
    label: "Jogar",
    icon: "sword",
    to: "/",
    entries: [
      { to: "/", label: "Estrada & Missão", icon: "castle" },
      { to: "/estudar", label: "Batalha (Estudar)", icon: "sword" },
    ],
  },
  {
    id: "jornada",
    label: "Jornada",
    icon: "map",
    to: "/semana",
    entries: [
      { to: "/semana", label: "Agenda da Semana", icon: "glass" },
      { to: "/jornada", label: "Ciclo da Volta", icon: "map" },
      { to: "/revisoes", label: "Revisões", icon: "scroll" },
    ],
  },
  {
    id: "atributos",
    label: "Atributos",
    icon: "book",
    to: "/materias",
    entries: [{ to: "/materias", label: "Matérias & Assuntos", icon: "book" }],
  },
  {
    id: "mochila",
    label: "Mochila",
    icon: "bag",
    to: "/conquistas",
    entries: [{ to: "/conquistas", label: "Mochila & Conquistas", icon: "bag" }],
  },
  {
    id: "guilda",
    label: "Guilda",
    icon: "castle",
    to: "/oraculo",
    entries: [
      { to: "/oraculo", label: "Oráculo", icon: "orb" },
      { to: "/simulados", label: "Simulados", icon: "skull", requiresMockExams: true },
      { to: "/desempenho", label: "Desempenho", icon: "chart" },
      { to: "/conta", label: "Conta", icon: "exit" },
    ],
  },
] as const;

export const isActive = (pathname: string, to: string) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

/** Descobre qual aba do Códice corresponde à rota atual. */
export function codexTabForPath(pathname: string): CodexTab {
  if (pathname === "/edital" || pathname.startsWith("/edital/")) {
    return CODEX_TABS.find((t) => t.id === "atributos")!;
  }
  const found = CODEX_TABS.find((tab) => tab.entries.some((entry) => isActive(pathname, entry.to)));
  return found ?? CODEX_TABS[0];
}

export function visibleSubEntries(tab: CodexTab, showMockExams: boolean): NavEntry[] {
  return tab.entries.filter((entry) => !entry.requiresMockExams || showMockExams);
}
