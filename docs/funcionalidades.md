# Inventário de Funcionalidades do Icle

Documento de referência baseado no estado atual do código-fonte, descrevendo o que o Icle faz e como cada módulo funciona.

---

## 1. Visão geral

O **Icle** é um aplicativo de organização e acompanhamento de **estudos no geral** (concursos, ENEM/vestibular, faculdade, certificações, programação/tech, idiomas e autodidatismo), estruturado em torno do conceito de **estudo cíclico** (sem cronograma rígido dia a dia). A proposta central é:
- O estudante cria uma **campanha de estudo** (começando do zero ou escolhendo um modelo pronto por categoria) e define quantas horas por semana pretende estudar.
- O sistema monta um **ciclo de estudos** proporcional ao peso de cada matéria, garantindo que uma volta do ciclo some a meta semanal.
- A cada bloco do ciclo, o app sugere o próximo assunto, oferece cronômetro integrado (com Pomodoro, som e atalhos opcionais), registra a sessão (`Teoria`, `Prática`, `Questões` ou `Revisão`), agenda revisões espaçadas configuráveis e gamifica o progresso com uma estética leve de RPG.

### Mapeamento: Domínio × Metáforas de RPG na UI

No código (`packages/domain`, `packages/db`, `apps/api`), os nomes são estritamente do domínio de estudos (`Exam`, `CycleItem`, `Subject`, `Topic`, `StudySession`, `Review`, `MockExam`). As metáforas de RPG aparecem apenas nos textos e componentes de interface:

| Conceito no Domínio (`@icle/domain`) | Metáfora na UI | Significado |
| --- | --- | --- |
| `Exam` | **Campanha** | Objetivo de estudo (nome, foco/cargo opcional, instituição/banca opcional, data alvo opcional, tipo de estudo, simulados opcionais, horas/semana). |
| `Cycle` / `CycleItem` | **Jornada** / **Bloco** | Sequência cíclica de matérias; uma volta completa equivale à meta semanal. |
| `Subject` | **Atributo** / **Matéria** | Disciplina ou tema, priorizado por `weight` (ou `questions × pointsPerQuestion` em provas). |
| `Topic` | **Assunto** / **Subassunto** | Item do conteúdo (árvore hierárquica). |
| `StudySession` | **Sessão de estudo** | Registro de tempo estudado (`Teoria`, `Prática`, `Questões`, `Revisão`), questões/acertos opcionais e anotação. |
| `Review` | **Revisão** | Revisão espaçada agendada automaticamente (padrão 1, 7 e 30 dias; presets ou desligável). |
| `MockExam` | **Chefe da volta** / **Simulado** | Prova completa opcional por campanha, registrada ao fechar uma volta do ciclo. |
| `Contract` (derivado) | **Contratos do dia** | 3 missões diárias geradas automaticamente (adaptam o 3º contrato para prática ou questões conforme o perfil da campanha). |
| `Player` / `levelInfo` | **Patente** / **XP** / **Mascote** | Nível, patente estudo/RPG (*Aprendiz* → *Lenda*), chapéu e skin do mascote axolote. |
| *(Planejado)* | **Guilda** | Grupos de amigos com liga semanal (oculto do menu principal enquanto em construção). |
| `agent-context` / MCP | **Oráculo** | Integração com IA externa (prompt copiar/colar ou conexão via MCP + OAuth). |

---

## 2. App Web (`apps/web`)

SPA em React 19 + Vite + TanStack Router (`src/routes/`) e organização por features (`src/features/`).

### Rotas públicas e de autenticação
- `/entrar`: login com e-mail/senha, Google OAuth e proteção Turnstile (quando configurado).
- `/criar-conta`: cadastro de conta (respeita `SIGNUP_MODE`; exibe lista de espera com campo opcional *"O que você está estudando?"* quando fechado).
- `/verifique-seu-email`, `/recuperar-senha`, `/redefinir-senha`: verificação de e-mail e recuperação de senha.
- `/termos` e `/privacidade`: visualização dos documentos legais.
- `/conectar-ia`: página de autorização OAuth para conectar clientes MCP externos ao Oráculo.

### Rotas logadas (`/_app/*`)
Todas exigem sessão (`requireSession`), abrem o banco local (`StoreProvider`), exibem o `AppShell` e aplicam o `LegalGate`:

- `/` (`inicio`): **Início** — visão geral do dia com o próximo bloco do ciclo, contratos do dia, revisões vencidas, resumo da semana e matérias (com leituras granulares via `useLiveQuery`).
- `/comecar` (`comecar`): **Onboarding** — fluxo rápido de **Começar do zero** (nome, tipo de estudo, horas/semana e adição rápida de matérias separadas por vírgula) ao lado de **Modelos prontos** por categoria (*Concursos*, *Vestibular e ENEM*, *Programação e Tech*, *Idiomas*, *Certificações*).
- `/estudar` (`estudar`): **Estudar** — guia do bloco com sugestão inteligente de ação (`Teoria`, `Prática`, `Questões`, `Revisão`), **"Onde você parou"** (última sessão e anotação), **Roteiro e material** da matéria/assunto com links `http`/`https` clicáveis e edição inline, criação rápida de **+ Novo assunto**, cronômetro com Pomodoro opcional (`Livre`, `25/5`, `50/10`), som suave opcional, atalhos (`Espaço` e `R`) e registro com campo *"Onde parei / próximo passo"* (e questões discretas fora do tipo `Questões`).
- `/jornada` (`jornada`): **Jornada (Ciclo)** — visualização, edição e reordenação dos blocos do ciclo.
- `/materias` (`edital`, com redirect de `/edital` → `/materias`): **Matérias** — dados da campanha (com tipo de estudo e toggle de simulados), matérias com destaque para **Peso / Prioridade**, **Material / Roteiro da matéria** (com links clicáveis), seção expansível "Calcular por questões da prova", árvore de assuntos/subassuntos com roteiro/material por assunto, busca e filtro (`Todos`, `Pendentes`, `Estudados`).
- `/revisoes` (`revisoes`): **Revisões** — vencidas e próximas, com presets de intervalo (*Padrão 1-7-30*, *Intensivo 1-3-7-15*, *Leve 3-14-30*, *Desligado*) e personalização.
- `/semana` (`semana`): **Semana** — meta semanal, distribuição por matéria e histórico de sessões com busca em anotações/assuntos e filtros por matéria e tipo (com leituras granulares via `useLiveQuery`).
- `/simulados` (`simulados`): **Simulados** — opcional por campanha (ativo por padrão em provas/concursos/vestibular/certificações, oculto do menu e do tabuleiro quando desativado, com ativação em um clique).
- `/desempenho` (`desempenho`): **Desempenho** — horas, sessões e aproveitamento por matéria e assunto (leituras granulares via `useLiveQuery`).
- `/conquistas` (`conquistas`): **Conquistas** — XP, nível, patentes, medalhas e seleção de skin do mascote.
- `/oraculo` (`oraculo`): **Oráculo** — prompts estruturados (revisar semana e importar plano/ementa/roadmap/syllabus/edital), conexões MCP/OAuth e caixa de propostas com prévia antes → depois.
- `/conta` (`conta`): **Conta** — perfil, editar nome, trocar senha, notificações/avisos, exportar dados (LGPD: JSON/CSV), preferências de cookies e exclusão de conta.
- `/guilda`: rota reservada em construção (oculta da navegação principal).

### Recursos transversais (`src/global/` e `src/platform/`)
- **Cronômetro global (`global/timer/`)**: estado persistido em `platform.preferences`, título da aba, som opcional (Web Audio API) e notificação ao fim do bloco (`TimerTicker`).
- **Comemorações (`celebrationStore`)**: feedback de XP, nível, volta, meta semanal e conquistas.
- **Offline / PWA e Sync**: TanStack DB (`@icle/sync/client` sem Zod no boot inicial) + SQLite OPFS/Capacitor carregado sob demanda e `SyncBanner`.
- **Legal Gate e Cookies**: aceite versionado de Termos/Privacidade e consentimento granular de cookies.

---

## 3. Domínio e Gamificação (`packages/domain`)

Pacote puro (sem React, DOM ou I/O):
- **Ciclo e Alocação (`allocation.ts`, `cycle.ts`)**: volta do ciclo soma `hoursPerWeek`, ponderada por `weight` ou `questions × pointsPerQuestion`.
- **Matérias, Assuntos e Sugestão (`topics.ts`, `syllabus.ts`)**: árvore de `Topic`, roteiro/material (`note`) em matérias e assuntos (`updateTopicNote`), "estudado" derivado das sessões (`isTopicStudied`), `suggestNextTopic`, `suggestStudyAction` (sugestão de tipo e contexto "onde parou"), `REVIEW_OFFSET_PRESETS` e `setReviewOffsets` (incluindo `[]` para desligar).
- **Sessões (`sessions.ts`)**: `recordSession`, `updateSession` e `deleteSession` (desfazendo ciclo e revisões com precisão).
- **Revisões Espaçadas (`reviews.ts`)**: intervalos configuráveis e ajuste adaptativo reversível.
- **Simulados (`mockExams.ts`, `types.ts`)**: `examUsesMockExams` deriva o padrão do `kind` e respeita `mockExamsEnabled`.
- **Métricas e Metas Históricas (`performance.ts`, `weekTargets.ts`)**: janela de 6 semanas (`ACCURACY_WINDOW_DAYS`) e retratos semanais (`ensureWeekTarget`, `weekTargetFor`).
- **Catálogo de Modelos (`examCatalog.ts`)**: `CATALOG_CATEGORIES` + `EXAM_CATALOG` cobrindo Concursos, Vestibular/ENEM, Programação/Tech, Idiomas e Certificações.
- **Gamificação (`game/`)**:
  - **XP (`xp.ts`, `constants.ts`)**: 1 XP/minuto (máx. 6h/sessão e 16h/dia), 2 XP/acerto, 20 XP/revisão em dia, 200 XP/volta, 300 XP/semana na meta.
  - **Níveis e Patentes (`levels.ts`)**: `50 × n × (n - 1)`, patentes *Aprendiz* (1), *Explorador* (5), *Estudioso* (10), *Erudito* (20), *Mestre* (30), *Sábio* (45), *Grão-Mestre* (60), *Lenda* (80), com chapéus e skins do mascote axolote.
  - **Contratos (`contracts.ts`)**: 3 contratos diários com fallback universal de prática para campanhas sem questões.
  - **Conquistas (`achievements.ts`)**: métricas pré-agregadas em passagem única.

---

## 4. Oráculo / IA (`packages/agent-context`, `apps/api/src/mcp`)

Toda resposta de IA é validada por Zod e aplicada apenas após confirmação na prévia:
- **Contexto e Tarefas (`packages/agent-context`)**: `buildStudyContext` (incluindo roteiros/materiais de matérias e assuntos), `syllabusTask` (aceita edital, ementa, roadmap ou syllabus, com `role` e `note` opcionais), `weeklyReviewTask` (mentor de estudos cíclicos com suporte a `setSubjectNote`, `addTopics` e `setTopicNote`) e `NewExamSchema` (nova campanha com `kind`, `mockExamsEnabled` e `note` por matéria/assunto).
- **Servidor MCP e OAuth (`apps/api/src/mcp/`)**: tools `contexto_de_estudo`, `listar_propostas`, `propor_alteracoes`, `propor_plano` e alias compatível `propor_concurso` (com `propostaId` opcional para atualizar proposta pendente própria sem duplicar), com fluxo OAuth completo em `/conectar-ia`.

---

## 5. Backend, Sync, Mobile e Site

- **API (`apps/api`, `packages/db`, `packages/sync`)**: Hono no Cloudflare Workers + D1 (Drizzle, migrações até `0011_roteiro_e_material.sql`) + Durable Object `UserHub` (WebSocket sync), Better Auth (cookie + Bearer), rate limiting, quotas D1, Web Push, LGPD export, waitlist com `study_goal` e helper compartilhado de mapeamento D1 (`apps/api/src/data/rows.ts`).
- **Sync (`packages/sync`)**: tipos/metadados separados de Zod (`meta.ts`) para manter `@icle/sync/client` leve.
- **Mobile (`apps/mobile`)**: casca Capacitor Android com armazenamento seguro, SQLite nativo, notificações locais e serviço foreground `StudyTimer`.
- **Site Institucional (`apps/site`)**: Astro no estilo **Guilda de Pergaminho**, posicionado para estudos gerais (concursos, ENEM, faculdade, código, idiomas e certificações), com formulário de lista de espera coletando e-mail e objetivo opcional (`studyGoal`).
