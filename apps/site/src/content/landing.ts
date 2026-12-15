export interface GuildBlockCard {
  roman: string;
  state: "done" | "now" | "locked" | "boss";
  code: string;
  color: string;
  subject: string;
  topic: string;
  minutes: string;
  xp: string;
}

export interface DailyContract {
  text: string;
  xp: string;
  done: boolean;
}

export interface ReviewItem {
  subject: string;
  topic: string;
  code: string;
  color: string;
  due: string;
  overdue?: boolean;
  xp: string;
}

export interface SubjectAttr {
  code: string;
  name: string;
  color: string;
  stars: number;
  meta: string;
}

export interface RankShowcase {
  rank: string;
  level: string;
  body: string;
  hat: string;
  alt: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export const journeyCards: GuildBlockCard[] = [
  {
    roman: "I",
    state: "done",
    code: "PT",
    color: "var(--teal)",
    subject: "Português",
    topic: "Crase e concordância",
    minutes: "40 min",
    xp: "+80 XP",
  },
  {
    roman: "II",
    state: "now",
    code: "ED",
    color: "var(--rose)",
    subject: "Estruturas",
    topic: "Árvores balanceadas",
    minutes: "50 min",
    xp: "+100 XP",
  },
  {
    roman: "III",
    state: "locked",
    code: "IN",
    color: "var(--gold)",
    subject: "Inglês Técnico",
    topic: "Leitura e fala ativa",
    minutes: "30 min",
    xp: "+60 XP",
  },
  {
    roman: "CHEFE",
    state: "boss",
    code: "SM",
    color: "var(--maroon)",
    subject: "Simulado da volta",
    topic: "Opcional por campanha",
    minutes: "Prova",
    xp: "+200 XP",
  },
];

export const dailyContracts: DailyContract[] = [
  { text: "Concluir 1 bloco da jornada", xp: "+50 XP", done: true },
  { text: "Fazer 2 revisões no prazo", xp: "+40 XP", done: false },
  { text: "Registrar 30 min de prática ou 15 questões", xp: "+60 XP", done: false },
];

export const reviewQueue: ReviewItem[] = [
  {
    code: "CO",
    color: "var(--rose)",
    subject: "Direito Constitucional",
    topic: "Controle de constitucionalidade · 1 dia",
    due: "Hoje",
    overdue: true,
    xp: "+20 XP",
  },
  {
    code: "PT",
    color: "var(--teal)",
    subject: "Português",
    topic: "Concordância verbal · 7 dias",
    due: "Em 2 dias",
    xp: "+20 XP",
  },
  {
    code: "ED",
    color: "var(--green)",
    subject: "Estruturas de Dados",
    topic: "Grafos e busca em largura · 30 dias",
    due: "Em 6 dias",
    xp: "+20 XP",
  },
];

export const weekBars = [
  { day: "Seg", hours: "2h30", pct: 74, color: "var(--teal)" },
  { day: "Ter", hours: "3h10", pct: 92, color: "var(--gold)" },
  { day: "Qua", hours: "1h45", pct: 52, color: "var(--rose)" },
  { day: "Qui", hours: "2h40", pct: 78, color: "var(--green)" },
  { day: "Sex", hours: "2h15", pct: 66, color: "var(--teal)" },
  { day: "Sáb", hours: "1h45", pct: 52, color: "var(--gold)" },
];

export const subjectAttributes: SubjectAttr[] = [
  { code: "CO", name: "Concursos", color: "var(--rose)", stars: 4, meta: "Peso por questão" },
  { code: "EN", name: "ENEM", color: "var(--teal)", stars: 3, meta: "Redação + áreas" },
  { code: "CD", name: "Código", color: "var(--green)", stars: 5, meta: "Teoria e prática" },
  { code: "ID", name: "Idiomas", color: "var(--gold)", stars: 3, meta: "Revisão 1-7-30" },
];

export const rankGallery: RankShowcase[] = [
  {
    rank: "Aprendiz",
    level: "Nível 1",
    body: "/art/axolote-rosa-parado.svg",
    hat: "/art/chapeu-capelo.svg",
    alt: "Axolote rosa com capelo representando a patente Aprendiz",
  },
  {
    rank: "Mestre",
    level: "Nível 30",
    body: "/art/axolote-dourado-comemorando.svg",
    hat: "/art/chapeu-mago.svg",
    alt: "Axolote dourado com chapéu de mago representando a patente Mestre",
  },
  {
    rank: "Lenda",
    level: "Nível 80",
    body: "/art/axolote-selvagem-parado.svg",
    hat: "/art/chapeu-coroa.svg",
    alt: "Axolote selvagem com coroa representando a patente Lenda",
  },
];

export const oracleFacts = [
  "Prévia antes e depois de cada alteração sugerida",
  "Nenhuma mudança entra na sua jornada sem aprovação",
  "Usa a sua conta de IA, sem cobrança extra no Icle",
];

export const faq: FaqItem[] = [
  {
    q: "O Icle é gratuito?",
    a: "Sim. Você cria a conta sem cartão e sem período de teste, e o código-fonte é aberto sob licença FSL-1.1.",
  },
  {
    q: "O ciclo serve para concursos, ENEM e código?",
    a: "Sim. O ciclo funciona para concursos, ENEM, faculdade, certificações, programação e idiomas.",
  },
  {
    q: "O app Icle funciona sem internet?",
    a: "Sim. Blocos, cronômetro e sessões ficam salvos no aparelho e sincronizam quando a rede volta.",
  },
  {
    q: "O Icle traz aulas ou banco de questões?",
    a: "Não. O Icle organiza o ciclo, mede a semana e agenda revisões; o material de estudo é o seu.",
  },
  {
    q: "Posso baixar meus dados do Icle e sair?",
    a: "Sim. Na tela Conta você exporta tudo em JSON ou CSV e exclui a conta quando quiser.",
  },
];

export const oracleDiagramSpec = {
  layout: "hub",
  alt: "O Oráculo MCP conecta o Icle ao Claude, ChatGPT, Perplexity, Gemini e Android para ler o contexto semanal e propor ajustes.",
  center: {
    label: "Oráculo MCP",
    icon: "mcp",
  },
  spokes: [
    { label: "Claude", icon: "claude" },
    { label: "ChatGPT", icon: "openai" },
    { label: "Perplexity", icon: "perplexity" },
    { label: "Gemini", icon: "gemini" },
    { label: "Android", icon: "android" },
  ],
};
