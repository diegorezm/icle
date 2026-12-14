# Inventário de Funcionalidades do Icle

Documento de referência baseado no estado atual do código-fonte, criado para mapear o que o Icle faz hoje, como cada módulo funciona e o que está acoplado à temática de concursos públicos versus o que já é genérico para estudos em geral.

---

## 1. Visão geral e objetivo atual

O **Icle** é um aplicativo de organização e acompanhamento de estudos para **concursos públicos**, estruturado em torno do conceito de **estudo cíclico** (sem cronograma rígido dia a dia). A proposta central é:
- O estudante escolhe um concurso (do catálogo pronto ou criando o seu) e define quantas horas por semana pretende estudar.
- O sistema monta um **ciclo de estudos** proporcional ao peso de cada matéria no edital, garantindo que uma volta do ciclo some a meta semanal.
- A cada bloco do ciclo, o app sugere o próximo assunto, oferece cronômetro integrado, registra a sessão de estudo, agenda revisões espaçadas e gamifica o progresso com uma estética leve de RPG.

### Mapeamento: Domínio × Metáforas de RPG na UI

No código (`packages/domain`, `packages/db`, `apps/api`), os nomes são estritamente do domínio de estudos. As metáforas de RPG aparecem apenas nos textos e componentes de interface:

| Conceito no Domínio (`@icle/domain`) | Metáfora na UI | Significado |
| --- | --- | --- |
| `Exam` | **Campanha** / **Concurso** | Objetivo de estudo (nome, cargo, banca, data da prova, horas/semana). |
| `Cycle` / `CycleItem` | **Jornada** / **Bloco** | Sequência cíclica de matérias; uma volta completa equivale à meta semanal. |
| `Subject` | **Atributo** / **Matéria** | Disciplina do edital, com peso ou número de questões. |
| `Topic` | **Assunto** / **Subassunto** | Item do conteúdo programático (árvore hierárquica). |
| `StudySession` | **Sessão de estudo** | Registro de tempo estudado (`Teoria`, `Questões`, `Revisão`), questões e acertos. |
| `Review` | **Revisão** | Revisão espaçada agendada automaticamente (1, 7 e 30 dias). |
| `MockExam` | **Chefe da volta** / **Simulado** | Prova completa registrada ao fechar uma volta do ciclo. |
| `Contract` (derivado) | **Contratos do dia** | 3 missões diárias geradas automaticamente a partir das prioridades atuais. |
| `Player` / `levelInfo` | **Patente** / **XP** / **Mascote** | Nível, patente de carreira pública, chapéu e skin do mascote axolote. |
| *(Planejado)* | **Guilda** | Grupos de amigos com liga semanal (atualmente em construção). |
| `agent-context` / MCP | **Oráculo** | Integração com IA externa (prompt copiar/colar ou conexão via MCP + OAuth). |

---

## 2. App Web (`apps/web`)

SPA em React 19 + Vite + TanStack Router (`src/routes/`) e organização por features (`src/features/`).

### Rotas públicas e de autenticação
- `/entrar` (`entrar.tsx`): login com e-mail/senha, Google OAuth e proteção Turnstile (quando configurado).
- `/criar-conta` (`criar-conta.tsx`): cadastro de conta (respeita `SIGNUP_MODE` da API; exibe lista de espera quando fechado).
- `/verifique-seu-email` (`verifique-seu-email.tsx`): instrução e reenvio de verificação de e-mail.
- `/recuperar-senha` (`recuperar-senha.tsx`) e `/redefinir-senha` (`redefinir-senha.tsx`): fluxo de recuperação de senha.
- `/termos` (`termos.tsx`) e `/privacidade` (`privacidade.tsx`): visualização dos documentos legais.
- `/conectar-ia` (`conectar-ia.tsx`, feature `conectar`): página de autorização OAuth para conectar clientes MCP externos (como Claude/ChatGPT) ao Oráculo.

### Rotas logadas (`/_app/*`)
Todas exigem sessão (`requireSession`), abrem o banco local (`StoreProvider`), exibem o `AppShell` e aplicam o `LegalGate` (exige aceite de termos/privacidade pendentes):

- `/` (`index.tsx`, feature `inicio`): **Início** — visão geral do dia com o próximo bloco do ciclo, contratos do dia, resumo de XP/nível/ofensiva e atalho para iniciar estudo.
- `/comecar` (`comecar.tsx`, feature `comecar`): **Onboarding** — escolha de concurso pronto do catálogo (`EXAM_CATALOG`) ou criação manual, definição de horas semanais e geração inicial do ciclo.
- `/estudar` (`estudar.tsx`, feature `estudar`): **Estudar** — seleção de matéria/assunto (com sugestão automática), cronômetro em tempo real e formulário para registrar sessão (`Teoria`, `Questões`, `Revisão`, minutos, questões/acertos, nota).
- `/jornada` (`jornada.tsx`, feature `jornada`): **Jornada (Ciclo)** — visualização da sequência de blocos do ciclo, volta atual, progresso na volta e edição/reordenação dos blocos.
- `/edital` (`edital.tsx`, feature `edital`): **Edital** — CRUD de matérias (peso, questões, pontos por questão) e árvore de assuntos/subassuntos, além de alternância/criação de concursos.
- `/revisoes` (`revisoes.tsx`, feature `revisoes`): **Revisões** — lista de revisões pendentes, atrasadas e concluídas, com opção de concluir (registrando sessão) ou ajustar data.
- `/semana` (`semana.tsx`, feature `semana`): **Semana** — acompanhamento da meta semanal de horas, distribuição por matéria e histórico de semanas anteriores (`WeekTarget`).
- `/simulados` (`simulados.tsx`, feature `simulados`): **Simulados** — registro e histórico de simulados completos (por volta do ciclo), com acertos por matéria.
- `/desempenho` (`desempenho.tsx`, feature `desempenho`): **Desempenho** — métricas de aproveitamento (janela de 6 semanas), horas estudadas e evolução por matéria.
- `/conquistas` (`conquistas.tsx`, feature `conquistas`): **Conquistas** — exibição de XP, nível, patente, medalhas/conquistas desbloqueadas e seleção de skin do mascote.
- `/oraculo` (`oraculo.tsx`, feature `oraculo`): **Oráculo** — exportação de contexto/prompts para IA (importar edital, revisar semana, montar concurso), gerenciamento de conexões MCP/OAuth e revisão/aplicação de propostas enviadas pela IA.
- `/conta` (`conta.tsx`, feature `conta`): **Conta** — perfil do usuário, preferências (notificações push/lembretes), exportação de dados (LGPD) e encerramento de conta.
- `/guilda` (`guilda.tsx`): **Em construção** — exibe `UnderConstruction` informando que grupos de amigos com liga semanal chegarão em uma fase futura.

### Recursos transversais (`src/global/` e `src/platform/`)
- **Cronômetro global (`global/timer/`)**: estado persistido em `platform.preferences`, atualização do título da aba e aviso sonoro/notificação ao fim do bloco (`TimerTicker`).
- **Comemorações (`celebrationStore`)**: feedback visual de XP ganho, subida de nível, conclusão de volta ou meta semanal após registrar estudo.
- **Offline / PWA e Sync**: banco local reativo com TanStack DB (`@icle/sync/client`) e banner de status de sincronização.
- **Legal Gate e Cookies**: `LegalGate` bloqueia o uso até o aceite da versão vigente dos Termos e Privacidade; `CookieBanner` no `__root.tsx`.

---

## 3. Domínio e Gamificação (`packages/domain`)

Pacote puro (sem React, DOM ou I/O), com todas as regras de negócio:

- **Ciclo e Alocação (`allocation.ts`, `cycle.ts`)**:
  - Uma volta do ciclo soma a meta semanal (`hoursPerWeek`).
  - O peso de cada matéria é calculado por `questions * pointsPerQuestion` ou `weight` explícito.
  - A alocação distribui os minutos proporcionalmente e gera blocos (`CycleItem`) ordenados.
- **Matérias, Assuntos e Sugestão (`topics.ts`, `syllabus.ts`)**:
  - Árvore de `Topic` com `parentId` e `position`.
  - "Estudado" é derivado das sessões (`isTopicStudied`), nunca armazenado como campo booleano.
  - `suggestNextTopic` sugere o próximo assunto a estudar na matéria.
- **Sessões (`sessions.ts`)**:
  - `recordSession` é a única forma de registrar estudo (avança o ciclo quando vinculada a um `cycleItemId`, agenda revisões se aplicável).
  - `updateSession` e `deleteSession` corrigem ou desfazem efeitos colaterais (inclusive devolvendo a posição do ciclo se for a `lastCycleSessionId` e reabrindo/excluindo revisões).
- **Revisões Espaçadas (`reviews.ts`)**:
  - Ciclos padrão de **1, 7 e 30 dias** após o estudo inicial.
  - Suporte a revisão adaptativa (adiantar/adiar data, registrando `shiftedBySessionId` e `shiftDays` para permitir desfazer ao excluir a sessão).
- **Simulados (`mockExams.ts`)**:
  - Registro de provas completas associadas a uma volta (`lap`), com questões e acertos por matéria.
- **Métricas e Metas Históricas (`performance.ts`, `weekTargets.ts`)**:
  - Aproveitamento calculado sobre uma janela de 6 semanas (`ACCURACY_WINDOW_DAYS`).
  - `ensureWeekTarget` e `weekTargetFor` congelam o retrato da meta da semana no início dela, preservando o histórico mesmo se o usuário alterar horas ou pesos depois.
- **Catálogo de Editais (`examCatalog.ts`)**:
  - Editais pré-cadastrados para início rápido (ex.: INSS Técnico, Banco do Brasil Escriturário, Caixa Técnico, etc., divididos por áreas como Previdência, Bancos, Polícia, Tribunais, Fiscal, Geral).
- **Gamificação (`game/`)**:
  - **XP (`xp.ts`, `constants.ts`)**: 1 XP/minuto estudado (com limites de sanidade: máx. 6h/sessão e 16h/dia), 2 XP/questão certa, 20 XP/revisão no prazo, 200 XP/volta completa, 300 XP/meta semanal batida.
  - **Níveis e Patentes (`levels.ts`)**: fórmula quadrática `50 * n * (n - 1)`. Patentes de carreira pública: *Estagiário* (1), *Técnico* (5), *Analista* (10), *Auditor* (20), *Procurador* (30), *Juiz* (45), *Desembargador* (60), *Ministro* (80).
  - **Mascote (`constants.ts`)**: chapéus (*capelo*, *mago*, *coroa*) e skins do axolote (*rosa*, *dourado*, *selvagem*, *melanoide*) desbloqueados por nível.
  - **Contratos (`contracts.ts`)**, **Conquistas (`achievements.ts`)** e **Ofensiva semanal (`player.ts`)** (conta semanas na meta batida, sem punir falta em um único dia).

---

## 4. Oráculo / IA (`packages/agent-context`, `apps/api/src/mcp`, `apps/web/src/features/oraculo`)

O Icle trata respostas de IA como dados não confiáveis: toda alteração sugerida passa por validação de schema Zod e exige revisão/confirmação explícita do usuário.

- **Contexto e Tarefas (`packages/agent-context`)**:
  - `buildStudyContext` gera um retrato estruturado do estudo atual do usuário.
  - Tarefas definidas (`tasks.ts`):
    - `importar-edital` (`SyllabusImportSchema`): extrai matérias, pesos/questões e assuntos/subassuntos de um edital colado/anexado.
    - Revisão semanal (`WeeklyReviewSchema`): analisa as últimas semanas e propõe `changes` estruturadas (`ChangeSchema`).
    - Criação de concurso (`exam.ts`): estrutura um novo concurso completo.
- **Servidor MCP e OAuth (`apps/api/src/mcp/`)**:
  - Servidor MCP (`server.ts`) com tools: `contextoDeEstudo`, `proporAlteracoes` e `proporConcurso`.
  - Fluxo OAuth completo (`oauth.ts`) integrado à rota `/conectar-ia` no app web para autorizar clientes externos.
- **Propostas (`apps/api/src/http/proposalRoutes.ts`, `apps/api/src/data/proposals.ts`)**:
  - A IA envia propostas que ficam armazenadas no backend; o usuário visualiza a prévia na tela do **Oráculo** e decide aplicar ou descartar.

---

## 5. Backend, Auth, Sync e Dados (`apps/api`, `packages/sync`, `packages/db`)

Worker Hono na Cloudflare (`apps/api`) servindo a API em `/api/*` e os assets do app web na mesma origem, com banco D1 (Drizzle ORM em `packages/db`).

- **Autenticação (`apps/api/src/auth/`)**:
  - Better Auth com e-mail/senha, Google OAuth e suporte a `Authorization: Bearer` (para o app mobile).
  - Rate limiting via bindings `AUTH_LIMITER` e `API_LIMITER`.
  - Modo de cadastro controlado por `SIGNUP_MODE` e rota `/api/lista-de-espera` (`waitlistRoutes.ts`).
- **Sync Offline-First (`packages/sync`, `apps/api/src/sync/`)**:
  - Protocolo baseado em `POST /api/sync/push` e `GET /api/sync/pull?since=`.
  - Avisos em tempo real via WebSocket (`GET /api/sync/ws`) orquestrados pelo Durable Object `UserHub` (`hub.ts`).
  - Todas as consultas passam por `userData(db, userId)` (`access.ts`), garantindo isolamento por usuário.
- **Web Push e Lembretes (`apps/api/src/push/`)**:
  - Assinatura VAPID (`/api/push`) e envio de lembretes agendados (`reminders.ts`, `send.ts`).
- **LGPD e Legal (`apps/api/src/http/exportRoutes.ts`, `apps/api/src/legal/`)**:
  - Exportação completa dos dados do usuário (`/api/export`).
  - Controle de versão e registro de aceite de Termos de Uso e Política de Privacidade (`/api/legal`).

---

## 6. App Mobile (`apps/mobile`)

Casca nativa **Capacitor** (focada em Android; iOS requer Mac/Xcode) em torno do build de `apps/web`:
- **Armazenamento seguro**: `@aparajita/capacitor-secure-storage` para tokens/sessão.
- **Banco local**: `@capacitor-community/sqlite` para persistência offline.
- **Cronômetro nativo**: plugin Android próprio `StudyTimer` (`android/app/src/main/java/app/icle/`) para manter o cronômetro em foreground/notificação.
- **Recursos nativos**: `@capacitor/local-notifications`, `@capacitor/haptics`, `@capacitor/keyboard`, `@capacitor/splash-screen`.
- **Adaptação de plataforma**: isolada em `apps/web/src/platform/native.ts`; as telas não verificam a plataforma diretamente.

---

## 7. Site Institucional (`apps/site`) e Design System (`packages/ui`)

- **Site Institucional (`apps/site`)**:
  - Construído em **Astro** com páginas: `/` (landing page), `/termos`, `/privacidade` e `/404`.
  - Apresenta as dores do estudo sem ciclo, os 3 passos de uso, a gamificação, FAQ e formulário de lista de espera (`Waitlist.astro` conectado a `/api/lista-de-espera`).
- **Design System (`packages/ui`)**:
  - Tokens de tema em `theme.css` (com testes de contraste em `contrast.test.ts`).
  - Componentes reutilizáveis (`Button`, `Sheet`, `BlockCard`, `XpBar`, `ContractRow`, `Mascot`, etc.) e manifesto de arte (`art.tsx`) para o mascote axolote, chapéus e ícones.

---

## 8. Acoplamento atual com "Concursos" vs. o que já é genérico

### O que hoje é específico de Concurso Público
1. **Modelo de dados (`Exam` e `Subject` em `packages/domain/src/types.ts`)**:
   - Entidade chamada `Exam`, com campos `role` (cargo), `board` (banca) e `examDate` (data da prova).
   - `Subject` possui `questions` (nº de questões) e `pointsPerQuestion` (pontos por questão), além de `weight`.
2. **Catálogo inicial (`packages/domain/src/examCatalog.ts`)**:
   - Editais prontos exclusivamente de concursos brasileiros (INSS, Banco do Brasil, Caixa, etc.).
3. **Gamificação (`packages/domain/src/game/constants.ts`)**:
   - Patentes nomeadas com cargos públicos: *Estagiário, Técnico, Analista, Auditor, Procurador, Juiz, Desembargador, Ministro*.
4. **Oráculo / IA (`packages/agent-context/src/tasks.ts`, `apps/api/src/mcp/tools/`)**:
   - Prompt de `importar-edital` assume *"editais de concursos públicos brasileiros"* e extração por cargo.
   - Tool MCP `proporConcurso`.
5. **Interface e Marketing (`apps/web`, `apps/site`)**:
   - Rota e tela `/edital` (termo "Edital").
   - Textos da landing page (`apps/site/src/content/landing.ts`) e FAQ focados em *"Escolha o concurso"*, *"Na prova, o peso cobra a diferença"*, *"Ainda não saiu o edital"*.

### O que já é genérico para estudos em geral
1. **Motor de ciclo de estudos (`allocation.ts`, `cycle.ts`)**: funciona com qualquer matéria e peso (`weight`), sem depender de concurso.
2. **Árvore de assuntos e sessões (`topics.ts`, `sessions.ts`)**: estrutura genérica de matérias → assuntos/subassuntos e registro de tempo/notas.
3. **Revisões espaçadas (`reviews.ts`)**: intervalos de 1, 7 e 30 dias e ajuste adaptativo servem para qualquer área de conhecimento.
4. **Metas semanais e métricas (`weekTargets.ts`, `performance.ts`)**: acompanhamento de horas por semana e aproveitamento de 6 semanas.
5. **Infraestrutura técnica (`apps/api`, `packages/sync`, `packages/db`, `apps/mobile`, `packages/ui`)**: autenticação, sync offline-first, push/lembretes, cronômetro global/nativo e design system são agnósticos ao tema de estudo.
