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
  /** Link direto na viga superior do desktop (o restante fica no menu "Mais"). */
  primary?: boolean;
  /** Exibida só quando a campanha ativa usa simulados. */
  requiresMockExams?: boolean;
};

/** Páginas principais do app. */
export const NAV: NavEntry[] = [
  { to: "/", label: "Início", icon: "castle", tab: true, primary: true },
  { to: "/semana", label: "Semana", icon: "glass", tab: true, primary: true },
  { to: "/estudar", label: "Estudar", icon: "sword", tab: true, primary: true },
  { to: "/revisoes", label: "Revisões", icon: "scroll", tab: true, primary: true },
  { to: "/materias", label: "Matérias", icon: "book", primary: true },
  { to: "/oraculo", label: "Oráculo", icon: "orb", primary: true },
  { to: "/jornada", label: "Jornada", icon: "map" },
  { to: "/simulados", label: "Simulados", icon: "skull", requiresMockExams: true },
  { to: "/desempenho", label: "Desempenho", icon: "chart" },
  { to: "/conquistas", label: "Conquistas", icon: "cup" },
];

export const isActive = (pathname: string, to: string) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
