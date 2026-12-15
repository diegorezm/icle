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

export type NavEntry = {
  to: NavPath;
  label: string;
  icon: IconName;
  /** Placa da barra inferior no celular. */
  tab?: boolean;
  /** Exibida só quando a campanha ativa usa simulados. */
  requiresMockExams?: boolean;
};

/** Páginas principais do app, na ordem da navegação lateral. */
export const NAV: NavEntry[] = [
  { to: "/", label: "Início", icon: "castle", tab: true },
  { to: "/jornada", label: "Jornada", icon: "map", tab: true },
  { to: "/estudar", label: "Estudar", icon: "sword", tab: true },
  { to: "/revisoes", label: "Revisões", icon: "scroll", tab: true },
  { to: "/semana", label: "Semana", icon: "glass" },
  { to: "/simulados", label: "Simulados", icon: "skull", requiresMockExams: true },
  { to: "/materias", label: "Matérias", icon: "book" },
  { to: "/desempenho", label: "Desempenho", icon: "chart" },
  { to: "/conquistas", label: "Conquistas", icon: "cup" },
  { to: "/oraculo", label: "Oráculo", icon: "orb" },
];

export const isActive = (pathname: string, to: string) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
