import type { StarterSubject } from "./onboarding";
import type { StudyKind } from "./types";

export const CATALOG_CATEGORIES = [
  "Concursos",
  "Vestibular e ENEM",
  "Programação e Tech",
  "Idiomas",
  "Certificações",
] as const;

export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number];

export type CatalogExam = {
  /** Chave estável, para referência. */
  id: string;
  name: string;
  /** Objetivo, foco ou cargo (opcional). */
  role?: string;
  /** Instituição ou banca (opcional). */
  board?: string;
  /** Categoria principal no catálogo de modelos prontos. */
  category: CatalogCategory;
  /** Tipo de campanha para ajustar defaults de UI (simulados, questões). */
  kind: StudyKind;
  /** Subárea para filtros opcionais (ex.: Previdência, Bancos, Web). */
  area: string;
  subjects: StarterSubject[];
};

/**
 * Modelos prontos por categoria: concursos, vestibular/ENEM, programação/tech,
 * idiomas e certificações. São pontos de partida editáveis — o estudante pode
 * ajustar matérias, pesos e assuntos depois ou começar do zero.
 */
export const EXAM_CATALOG: CatalogExam[] = [
  // --- Concursos ---
  {
    id: "inss-tecnico",
    name: "INSS",
    role: "Técnico do Seguro Social",
    board: "Cebraspe",
    category: "Concursos",
    kind: "exam",
    area: "Previdência e INSS",
    subjects: [
      { name: "Português", questions: 15, topics: ["Interpretação de textos", "Ortografia", "Crase", "Concordância", "Regência", "Pontuação"] },
      { name: "Direito Previdenciário", questions: 30, topics: ["Seguridade social", "Segurados e dependentes", "Benefícios", "Custeio", "Lei 8.213/1991"] },
      { name: "Direito Constitucional", questions: 10, topics: ["Direitos e garantias fundamentais", "Organização do Estado", "Administração pública"] },
      { name: "Direito Administrativo", questions: 10, topics: ["Atos administrativos", "Agentes públicos", "Lei 9.784/1999"] },
      { name: "Raciocínio Lógico", questions: 10, topics: ["Proposições", "Porcentagem", "Análise combinatória"] },
      { name: "Informática", questions: 10, topics: ["Windows", "Planilhas", "Segurança da informação"] },
      { name: "Ética no Serviço Público", questions: 5, topics: ["Decreto 1.171/1994", "Lei 8.112/1990"] },
    ],
  },
  {
    id: "bb-escriturario",
    name: "Banco do Brasil",
    role: "Escriturário",
    board: "Cesgranrio",
    category: "Concursos",
    kind: "exam",
    area: "Bancos",
    subjects: [
      { name: "Português", questions: 10, topics: ["Interpretação de textos", "Concordância", "Pontuação"] },
      { name: "Matemática Financeira", questions: 5, topics: ["Juros simples", "Juros compostos", "Amortização"] },
      { name: "Conhecimentos Bancários", questions: 10, topics: ["Sistema Financeiro Nacional", "Produtos bancários", "Prevenção à lavagem de dinheiro"] },
      { name: "Vendas e Negociação", questions: 15, topics: ["Marketing", "Técnicas de vendas", "Código de Defesa do Consumidor"] },
      { name: "Informática", questions: 15, topics: ["Navegadores", "Planilhas", "Segurança da informação"] },
      { name: "Inglês", questions: 5, topics: ["Interpretação de textos"] },
    ],
  },
  {
    id: "caixa-tecnico",
    name: "Caixa",
    role: "Técnico Bancário",
    board: "Cesgranrio",
    category: "Concursos",
    kind: "exam",
    area: "Bancos",
    subjects: [
      { name: "Português", questions: 10, topics: ["Interpretação de textos", "Coesão", "Concordância"] },
      { name: "Matemática Financeira", questions: 10, topics: ["Juros", "Descontos", "Taxas"] },
      { name: "Conhecimentos Bancários", questions: 15, topics: ["Sistema Financeiro Nacional", "Mercado financeiro", "Garantias"] },
      { name: "Atendimento e Vendas", questions: 10, topics: ["Atendimento ao cliente", "Ética nas vendas"] },
      { name: "Informática", questions: 10, topics: ["Segurança", "Aplicativos de escritório"] },
    ],
  },
  {
    id: "pf-agente",
    name: "Polícia Federal",
    role: "Agente",
    board: "Cebraspe",
    category: "Concursos",
    kind: "exam",
    area: "Polícia",
    subjects: [
      { name: "Português", questions: 20, topics: ["Interpretação de textos", "Sintaxe", "Pontuação"] },
      { name: "Direito Constitucional", questions: 15, topics: ["Direitos fundamentais", "Segurança pública"] },
      { name: "Direito Administrativo", questions: 15, topics: ["Poderes administrativos", "Atos administrativos"] },
      { name: "Direito Penal", questions: 15, topics: ["Teoria do crime", "Crimes contra a administração pública"] },
      { name: "Direito Processual Penal", questions: 15, topics: ["Inquérito policial", "Prisões"] },
      { name: "Raciocínio Lógico", questions: 10, topics: ["Lógica proposicional", "Probabilidade"] },
      { name: "Informática", questions: 20, topics: ["Redes", "Segurança da informação", "Banco de dados"] },
    ],
  },
  {
    id: "prf-policial",
    name: "PRF",
    role: "Policial Rodoviário Federal",
    board: "Cebraspe",
    category: "Concursos",
    kind: "exam",
    area: "Polícia",
    subjects: [
      { name: "Português", questions: 20, topics: ["Interpretação de textos", "Morfossintaxe"] },
      { name: "Legislação de Trânsito", questions: 30, topics: ["CTB", "Resoluções do Contran", "Infrações"] },
      { name: "Direito Constitucional", questions: 10, topics: ["Direitos fundamentais", "Segurança pública"] },
      { name: "Direito Penal", questions: 10, topics: ["Crimes de trânsito", "Teoria do crime"] },
      { name: "Raciocínio Lógico", questions: 10, topics: ["Proposições", "Probabilidade"] },
      { name: "Física", questions: 10, topics: ["Cinemática", "Dinâmica"] },
    ],
  },
  {
    id: "pc-escrivao",
    name: "Polícia Civil",
    role: "Escrivão",
    category: "Concursos",
    kind: "exam",
    area: "Polícia",
    subjects: [
      { name: "Português", questions: 15, topics: ["Interpretação de textos", "Redação oficial"] },
      { name: "Direito Penal", questions: 15, topics: ["Teoria do crime", "Crimes contra a pessoa"] },
      { name: "Direito Processual Penal", questions: 15, topics: ["Inquérito policial", "Ação penal"] },
      { name: "Direito Constitucional", questions: 10, topics: ["Direitos fundamentais"] },
      { name: "Informática", questions: 10, topics: ["Aplicativos de escritório", "Segurança"] },
    ],
  },
  {
    id: "trt-tecnico",
    name: "TRT",
    role: "Técnico Judiciário",
    board: "FCC",
    category: "Concursos",
    kind: "exam",
    area: "Tribunais",
    subjects: [
      { name: "Português", questions: 10, topics: ["Interpretação de textos", "Crase", "Concordância"] },
      { name: "Direito do Trabalho", questions: 10, topics: ["Contrato de trabalho", "Jornada", "Férias"] },
      { name: "Direito Processual do Trabalho", questions: 10, topics: ["Procedimentos", "Recursos"] },
      { name: "Direito Constitucional", questions: 8, topics: ["Direitos sociais", "Poder Judiciário"] },
      { name: "Direito Administrativo", questions: 8, topics: ["Lei 8.112/1990", "Atos administrativos"] },
      { name: "Raciocínio Lógico", questions: 6, topics: ["Proposições", "Sequências"] },
    ],
  },
  {
    id: "tjsp-escrevente",
    name: "TJ-SP",
    role: "Escrevente Técnico Judiciário",
    board: "Vunesp",
    category: "Concursos",
    kind: "exam",
    area: "Tribunais",
    subjects: [
      { name: "Português", questions: 24, topics: ["Interpretação de textos", "Gramática", "Redação oficial"] },
      { name: "Direito Processual Civil", questions: 10, topics: ["Atos processuais", "Prazos"] },
      { name: "Direito Processual Penal", questions: 10, topics: ["Inquérito", "Ação penal"] },
      { name: "Direito Penal", questions: 6, topics: ["Crimes contra a administração pública"] },
      { name: "Normas da Corregedoria", questions: 8, topics: ["Normas de serviço"] },
      { name: "Matemática", questions: 10, topics: ["Porcentagem", "Razão e proporção"] },
      { name: "Informática", questions: 10, topics: ["Windows", "Planilhas", "Correio eletrônico"] },
    ],
  },
  {
    id: "receita-auditor",
    name: "Receita Federal",
    role: "Auditor-Fiscal",
    board: "FGV",
    category: "Concursos",
    kind: "exam",
    area: "Fiscal",
    subjects: [
      { name: "Português", questions: 10, topics: ["Interpretação de textos", "Coesão e coerência"] },
      { name: "Direito Tributário", questions: 20, topics: ["Competência tributária", "Obrigação tributária", "Crédito tributário"] },
      { name: "Contabilidade", questions: 20, topics: ["Balanço patrimonial", "DRE", "Lançamentos"] },
      { name: "Legislação Tributária", questions: 20, topics: ["Imposto de renda", "IPI", "Contribuições"] },
      { name: "Direito Constitucional", questions: 10, topics: ["Sistema tributário nacional", "Direitos fundamentais"] },
      { name: "Direito Administrativo", questions: 10, topics: ["Atos administrativos", "Licitações"] },
    ],
  },
  {
    id: "sefaz-auditor",
    name: "Sefaz",
    role: "Auditor Fiscal estadual",
    category: "Concursos",
    kind: "exam",
    area: "Fiscal",
    subjects: [
      { name: "Português", questions: 10, topics: ["Interpretação de textos"] },
      { name: "Direito Tributário", questions: 20, topics: ["ICMS", "Código Tributário Nacional"] },
      { name: "Contabilidade", questions: 20, topics: ["Contabilidade geral", "Custos"] },
      { name: "Auditoria", questions: 10, topics: ["Normas de auditoria", "Amostragem"] },
      { name: "Matemática Financeira", questions: 10, topics: ["Juros", "Séries"] },
    ],
  },
  {
    id: "ibge-agente",
    name: "IBGE",
    role: "Agente Censitário",
    category: "Concursos",
    kind: "exam",
    area: "Geral",
    subjects: [
      { name: "Português", questions: 10, topics: ["Interpretação de textos", "Pontuação"] },
      { name: "Raciocínio Lógico", questions: 10, topics: ["Proposições", "Problemas"] },
      { name: "Conhecimentos Técnicos", questions: 20, topics: ["Geografia do Brasil", "Atividades censitárias"] },
      { name: "Ética no Serviço Público", questions: 10, topics: ["Código de ética"] },
    ],
  },
  {
    id: "prefeitura-administrativo",
    name: "Prefeitura",
    role: "Assistente Administrativo",
    category: "Concursos",
    kind: "exam",
    area: "Geral",
    subjects: [
      { name: "Português", questions: 10, topics: ["Interpretação de textos", "Ortografia", "Concordância"] },
      { name: "Matemática", questions: 10, topics: ["Porcentagem", "Regra de três"] },
      { name: "Noções de Administração", questions: 10, topics: ["Arquivologia", "Atendimento ao público"] },
      { name: "Informática", questions: 10, topics: ["Aplicativos de escritório", "Internet"] },
      { name: "Legislação Municipal", questions: 10, topics: ["Lei orgânica", "Estatuto dos servidores"] },
    ],
  },

  // --- Vestibular e ENEM ---
  {
    id: "enem",
    name: "ENEM",
    role: "Preparação completa",
    board: "INEP",
    category: "Vestibular e ENEM",
    kind: "exam",
    area: "ENEM",
    subjects: [
      { name: "Linguagens", questions: 45, topics: ["Interpretação de textos", "Literatura brasileira", "Gêneros textuais", "Língua estrangeira"] },
      { name: "Ciências Humanas", questions: 45, topics: ["História do Brasil", "Geografia agrária e urbana", "Filosofia", "Sociologia"] },
      { name: "Ciências da Natureza", questions: 45, topics: ["Mecânica e eletricidade", "Química orgânica", "Ecologia e genética"] },
      { name: "Matemática", questions: 45, topics: ["Porcentagem e razão", "Funções", "Geometria plana e espacial", "Probabilidade e estatística"] },
      { name: "Redação", weight: 30, topics: ["Estrutura dissertativo-argumentativa", "Repertório sociocultural", "Proposta de intervenção"] },
    ],
  },
  {
    id: "vestibular-geral",
    name: "Vestibular",
    role: "Fuvest / Unicamp / Estaduais",
    category: "Vestibular e ENEM",
    kind: "exam",
    area: "Vestibular",
    subjects: [
      { name: "Português e Literatura", questions: 20, topics: ["Obras obrigatórias", "Gramática aplicada", "Interpretação"] },
      { name: "Matemática", questions: 15, topics: ["Álgebra", "Trigonometria", "Geometria analítica"] },
      { name: "Física", questions: 12, topics: ["Mecânica", "Termodinâmica", "Eletromagnetismo"] },
      { name: "Química", questions: 12, topics: ["Estequiometria", "Equilíbrio químico", "Química orgânica"] },
      { name: "Biologia", questions: 12, topics: ["Citologia", "Fisiologia humana", "Genética e evolução"] },
      { name: "História e Geografia", questions: 15, topics: ["História contemporânea", "Geopolítica", "Brasil república"] },
      { name: "Redação", weight: 15, topics: ["Argumentação", "Coesão", "Reescrita de textos"] },
    ],
  },

  // --- Programação e Tech ---
  {
    id: "dev-web-fullstack",
    name: "Desenvolvimento Web Full-Stack",
    role: "Projetos e fundamentos",
    category: "Programação e Tech",
    kind: "general",
    area: "Web",
    subjects: [
      { name: "HTML, CSS e Acessibilidade", weight: 2, topics: ["Semântica HTML", "Flexbox e Grid", "Acessibilidade (WCAG)"] },
      { name: "JavaScript e TypeScript", weight: 4, topics: ["Assincronicidade e Promises", "Tipos avançados", "Estruturas de dados"] },
      { name: "Frontend (React)", weight: 3, topics: ["Estado e efeitos", "Roteamento", "Testes de interface"] },
      { name: "Backend e APIs", weight: 3, topics: ["REST e HTTP", "Autenticação e segurança", "Testes de integração"] },
      { name: "Banco de Dados e SQL", weight: 2, topics: ["Modelagem relacional", "Índices e consultas", "Migrações"] },
    ],
  },
  {
    id: "dev-backend",
    name: "Backend e Arquitetura",
    role: "Sistemas escaláveis",
    category: "Programação e Tech",
    kind: "general",
    area: "Backend",
    subjects: [
      { name: "Estruturas de Dados e Algoritmos", weight: 3, topics: ["Árvores e grafos", "Complexidade", "Programação dinâmica"] },
      { name: "APIs e Redes", weight: 2, topics: ["HTTP/2 e REST", "gRPC e WebSockets", "Rate limiting e cache"] },
      { name: "Bancos de Dados", weight: 3, topics: ["Transações e ACID", "Indexação", "Redis e filas"] },
      { name: "Arquitetura e Cloud", weight: 3, topics: ["Containers e Docker", "Observabilidade", "Design de sistemas"] },
    ],
  },
  {
    id: "dados-python",
    name: "Ciência de Dados e Python",
    role: "Análise e modelagem",
    category: "Programação e Tech",
    kind: "general",
    area: "Dados",
    subjects: [
      { name: "Python e Pandas", weight: 3, topics: ["Manipulação de dados", "Limpeza de datasets", "Visualização"] },
      { name: "SQL para Análise", weight: 2, topics: ["Joins e agregações", "Window functions", "CTEs"] },
      { name: "Estatística e Probabilidade", weight: 3, topics: ["Distribuições", "Testes de hipótese", "Regressão"] },
      { name: "Machine Learning", weight: 3, topics: ["Modelos supervisionados", "Validação cruzada", "Feature engineering"] },
    ],
  },

  // --- Idiomas ---
  {
    id: "ingles-geral",
    name: "Inglês",
    role: "Fluência no dia a dia",
    category: "Idiomas",
    kind: "general",
    area: "Idiomas",
    subjects: [
      { name: "Escuta (Listening)", weight: 3, topics: ["Podcasts e diálogos", "Shadowing", "Compreensão de notícias"] },
      { name: "Leitura (Reading)", weight: 2, topics: ["Artigos e livros", "Interpretação em contexto"] },
      { name: "Fala (Speaking)", weight: 3, topics: ["Pronúncia e entonação", "Conversação livre", "Resumo em voz alta"] },
      { name: "Gramática e Escrita", weight: 2, topics: ["Tempos verbais", "Phrasal verbs", "Escrita curta"] },
      { name: "Vocabulário", weight: 2, topics: ["Expressões frequentes", "Revisão ativa de palavras"] },
    ],
  },
  {
    id: "espanhol-geral",
    name: "Espanhol",
    role: "Comunicação e leitura",
    category: "Idiomas",
    kind: "general",
    area: "Idiomas",
    subjects: [
      { name: "Escuta e Pronúncia", weight: 3, topics: ["Áudios nativos", "Sotaques da América Latina e Espanha"] },
      { name: "Leitura e Vocabulário", weight: 2, topics: ["Falsos cognatos", "Textos jornalísticos"] },
      { name: "Gramática Aplicada", weight: 2, topics: ["Conjugação verbal", "Pronomes e preposições"] },
      { name: "Conversação e Escrita", weight: 3, topics: ["Diálogos cotidianos", "Redação de mensagens"] },
    ],
  },

  // --- Certificações ---
  {
    id: "aws-cloud",
    name: "AWS Cloud Practitioner",
    role: "CLF-C02",
    board: "Amazon Web Services",
    category: "Certificações",
    kind: "certification",
    area: "Cloud",
    subjects: [
      { name: "Conceitos de Nuvem", questions: 16, topics: ["Benefícios da nuvem", "Well-Architected Framework", "Economia em nuvem"] },
      { name: "Segurança e Conformidade", questions: 20, topics: ["Modelo de responsabilidade compartilhada", "IAM", "Criptografia e auditoria"] },
      { name: "Tecnologia e Serviços AWS", questions: 22, topics: ["EC2 e Lambda", "S3 e EBS", "VPC e redes", "RDS e DynamoDB"] },
      { name: "Faturamento e Suporte", questions: 7, topics: ["Modelos de preço", "AWS Organizations", "Planos de suporte"] },
    ],
  },
  {
    id: "anbima-cpa20",
    name: "ANBIMA CPA-20",
    role: "Mercado financeiro",
    board: "ANBIMA",
    category: "Certificações",
    kind: "certification",
    area: "Finanças",
    subjects: [
      { name: "Sistema Financeiro Nacional", questions: 5, topics: ["CMN e Banco Central", "CVM e SUSEP"] },
      { name: "Compliance, Ética e API", questions: 12, topics: ["Lavagem de dinheiro", "Suitability", "Código ANBIMA"] },
      { name: "Princípios de Economia e Finanças", questions: 6, topics: ["Política monetária", "Inflação e juros", "Câmbio"] },
      { name: "Instrumentos de Renda Fixa e Variável", questions: 14, topics: ["Títulos públicos e privados", "Ações", "Derivativos"] },
      { name: "Fundos de Investimento", questions: 14, topics: ["Classificação", "Tributação e come-cotas", "Marcação a mercado"] },
      { name: "Previdência e Gestão de Risco", questions: 9, topics: ["PGBL e VGBL", "Volatilidade e diversificação"] },
    ],
  },
];

/** Os modelos em destaque para atalho rápido no primeiro passo. */
export const POPULAR_EXAMS = /*#__PURE__*/ EXAM_CATALOG.filter((e) =>
  ["enem", "dev-web-fullstack", "ingles-geral", "inss-tecnico", "aws-cloud", "bb-escriturario"].includes(e.id),
);
