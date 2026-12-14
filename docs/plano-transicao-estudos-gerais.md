> [!WARNING]
> **ARQUIVO TEMPORÁRIO — REMOVER ASSIM QUE O PLANO ESTIVER COMPLETO.**
> Este documento guia a transição do Icle de "estudos para concursos" para "estudos no geral" (preparando o produto para monetização futura). Quando todas as fases abaixo estiverem concluídas e validadas, exclua este arquivo do repositório.

# Plano de Transição — Icle para Estudos no Geral

Baseado no inventário atual ([funcionalidades.md](./funcionalidades.md)) e no status técnico ([auditoria.md](./auditoria.md)).

## Norte estratégico (Produto + Monetização)

O núcleo técnico do Icle (estudo cíclico proporcional, árvore de assuntos, sessões, revisões espaçadas 1/7/30d, metas semanais, sync offline-first e gamificação leve) **já serve para qualquer tipo de estudo**.

Expandir de "concursos" para **estudos no geral** (concursos, ENEM/vestibular, faculdade, certificações, programação/tech, idiomas, autodidatismo) melhora retenção e viabilidade de monetização:
- **Menos churn sazonal:** o usuário não abandona o app quando uma prova passa — apenas inicia uma nova campanha de estudo.
- **Diferencial claro:** "estudo cíclico + revisão espaçada sem culpa por faltar um dia", posicionado de forma simples frente a planilhas, Notion e apps de checklist rígido.
- **Sem billing prematuro:** não construir gateway de pagamento antes de validar tração, mas desenhar a transição já alinhada às fronteiras naturais de **Gratuito vs. Pro** (ver seção [Preparação para monetização](#preparação-para-monetização)).

---

## Fase 1 — Decisões de produto e vocabulário ✅ (fechada em 2026-12-14)

Decisões aprovadas para guiar as próximas fases:

- [x] **Vocabulário da UI:**
  - `Concurso` → **Campanha**
  - `Edital` (`/edital`) → **Matérias** (manter redirect de `/edital` se a rota for renomeada)
  - `Cargo` / `Banca` / `Data da prova` → **Objetivo/Foco** (opcional), **Instituição/Banca** (opcional) e **Data alvo** (opcional)
- [x] **Tipos de estudo (`StudyType`):** `"Teoria" | "Prática" | "Questões" | "Revisão"` (cobrindo código, idiomas, projetos e provas).
- [x] **Simulados ("Chefe da volta"):** **opcional por campanha** — ativo por padrão em provas/concursos/vestibular/certificações e ocultável em campanhas de estudo livre.
- [x] **Patentes de gamificação (`RANKS`):** trilha estudo/RPG clássica substituindo cargos públicos:
  - Nível 1: **Aprendiz** · 5: **Explorador** · 10: **Estudioso** · 20: **Erudito** · 30: **Mestre** · 45: **Sábio** · 60: **Grão-Mestre** · 80: **Lenda**
- [x] **Onboarding (`/comecar`) e `/guilda`:** modelos prontos por categoria (**Concursos, ENEM, Tech, Idiomas, Certificações**) + **"Começar do zero"** em destaque; **ocultar `/guilda`** da navegação principal até existir de fato.
- [x] **Preparação de monetização nesta etapa:** foco 100% na transição + campo opcional na waitlist perguntando **"o que você estuda?"** para validar demanda por segmento (sem billing/entitlements ainda).

---

## Fase 2 — Domínio e Gamificação (`packages/domain`)

Alterações compatíveis com dados existentes (sem quebrar `AppData` v3 nem sync):

- [ ] **Flexibilizar `Exam` e `Subject` em `packages/domain/src/types.ts`:**
  - Tornar `role` opcional (ou aceitar string vazia sem travar criação/validação).
  - Avaliar campo opcional `kind?: "general" | "exam" | "course" | "certification"` para personalizar defaults de UI (ex.: mostrar "Questões × Pontos" e "Simulados" só quando fizer sentido).
  - Manter `weight` como forma principal de priorização de matérias e `questions`/`pointsPerQuestion` como modo opcional para provas.
- [ ] **Suporte a sessões sem questões (`sessions.ts`, `contracts.ts`, `performance.ts`):**
  - Adicionar `"Prática"` em `StudyType` (`"Teoria" | "Prática" | "Questões" | "Revisão"`) e atualizar `packages/sync` e validações correspondentes.
  - Adaptar `contracts.ts` para que, quando a campanha não tiver histórico de questões (ou não for focada em prova objetiva), os Contratos do dia sugiram metas universais (ex.: concluir bloco de prática/revisão ou avançar assunto pendente) em vez de exigir "10 questões na matéria mais fraca".
- [ ] **Desacoplar patentes em `packages/domain/src/game/constants.ts`:**
  - Substituir `RANKS` de cargos públicos por: *Aprendiz (1), Explorador (5), Estudioso (10), Erudito (20), Mestre (30), Sábio (45), Grão-Mestre (60), Lenda (80)* (atualizar `tests/game.test.ts`).
- [ ] **Evoluir catálogo inicial (`packages/domain/src/examCatalog.ts`):**
  - Reorganizar em **Modelos prontos** por categoria: *Concursos* (mantendo os atuais), *Vestibular/ENEM*, *Programação/Tech*, *Idiomas*, *Certificações* e destaque para *Começar do zero*.
- [ ] **Atualizar regras/testes do domínio** garantindo 100% de cobertura das funções puras e compatibilidade retroativa com dados existentes.

---

## Fase 3 — Oráculo / IA (`packages/agent-context` e `apps/api/src/mcp`)

- [ ] **Generalizar tarefas em `packages/agent-context/src/tasks.ts`:**
  - Evoluir `importar-edital` para aceitar **ementa de faculdade, roadmap de estudos, syllabus de certificação/curso ou edital de concurso** (não exigir `role`/cargo nem assumir "concursos públicos brasileiros").
  - Atualizar o papel de `weeklyReviewTask` para "mentor de estudos com ciclo de estudos" (tratando questões e data da prova como opcionais).
- [ ] **Generalizar MCP (`apps/api/src/mcp/`):**
  - Atualizar descrições das tools (`contextoDeEstudo`, `proporAlteracoes`) para linguagem de estudos gerais.
  - Criar/renomear fluxo de criação de campanha (`proporPlano` / manter compatibilidade ou alias se necessário para `proporConcurso`).

---

## Fase 4 — App Web (`apps/web`) e Site Institucional (`apps/site`)

### App Web
- [ ] **Onboarding (`/comecar`):**
  - Fluxo rápido de "Começar do zero" (nome da campanha + matérias + horas/semana em poucos segundos) ao lado dos modelos prontos por categoria.
  - Perguntar/registrar o tipo de estudo (opcional) para adaptar o vocabulário da campanha e gerar sinal de demanda por segmento.
- [ ] **Matérias (ex-`/edital`):**
  - Trocar copy e navegação para **Matérias** (e **Campanha** no lugar de Concurso); manter redirect de `/edital` caso a rota mude.
  - Priorizar **Peso / Prioridade** no `SubjectPanel` e recolher "Questões × Pontos" em seção expansível "Calcular por questões da prova".
  - Adicionar filtro de assuntos estudados/pendentes.
- [ ] **Estudar (`/estudar`) e Cronômetro:**
  - Suportar `"Prática"` e tornar o preenchimento de questões discreto quando a sessão não for `"Questões"`.
  - Melhorias de alto valor no cronômetro: pausas/Pomodoro opcional, som opcional de fim de bloco e atalhos de teclado.
- [ ] **Simulados (`/simulados`) e Histórico (`/semana`):**
  - Tornar Simulados opcional por campanha (ativo por padrão em provas/concursos/vestibular/certificações e ocultável em estudos livres).
  - Adicionar busca nas anotações e filtros por matéria/tipo em `/semana`.
- [ ] **Revisões e Conta (`/revisoes`, `/conta`):**
  - Expor presets de `reviewOffsets` (já suportado no domínio: ex. *Padrão 1-7-30*, *Intensivo 1-3-7-15*, *Desligado*).
  - Ocultar `/guilda` do menu principal enquanto estiver em construção.
  - Completar gestão básica de conta (editar nome, trocar senha, importar backup JSON).

### Site Institucional (`apps/site`)
- [ ] **Reposicionar `apps/site/src/content/landing.ts` e FAQ:**
  - Foco na dor universal: estudar sem cronograma engessado que quebra na primeira falta, com ciclo proporcional + revisões automáticas.
  - Mostrar exemplos reais de uso (concursos, faculdade, ENEM, programação, idiomas, certificações).
- [ ] **Waitlist com sinal de demanda:**
  - Adicionar um campo leve e opcional *"O que você está estudando?"* na lista de espera (e salvar no D1 em `waitlist`) para descobrir qual público converte melhor antes de priorizar marketing e features Pro.

---

## Fase 5 — Melhorias técnicas de sustentação (pós-limpeza)

Itens estruturais identificados na varredura técnica, para executar conforme o uso crescer:

- [ ] **Leituras granulares com `useLiveQuery`** nas telas mais pesadas (Início, Semana, Desempenho) para evitar recomputar `AppData` completo em bases com milhares de sessões.
- [ ] **Sincronizar formulários abertos** (`ExamForm`, `SubjectPanel`) com atualizações vindas de outro aparelho ou do Oráculo.
- [ ] **Consolidações internas:** pré-agregação de métricas em `packages/domain/src/game/achievements.ts` e helper compartilhado de mapeamento D1 entre `proposals.ts` e `sync.ts`.
- [ ] **Auditar chunk inicial do app logado (`apps/web`):** verificar o peso de `useStore` + `sqlite-core-adapter` (~108 kB gzip).

---

## Preparação para monetização

> Não implementar cobrança antes de validar demanda e retenção real. Usar esta matriz apenas como guia para não criar decisões que dificultem cobrar depois.

### Fronteira sugerida: Gratuito vs. Pro

| Camada | Gratuito (aquisição e hábito) | Pro (assinatura mensal/anual) |
| --- | --- | --- |
| **Campanhas** | 1 campanha ativa | Campanhas ilimitadas (ex.: Inglês + Faculdade + Certificação) |
| **Motor de estudo** | Ciclo completo, cronômetro, sessões, revisões 1/7/30 | Intervalos de revisão customizáveis + presets por campanha |
| **Sincronização** | Uso local/offline (ou sync básico) | Sync multi-dispositivo em tempo real (Web + Android/iOS) + Web Push |
| **Oráculo / IA** | Copiar/colar prompt estruturado | Conexão MCP direta e/ou IA embutida (importação de PDF/ementa e revisão semanal assistida sem copiar/colar) |
| **Métricas & Backup** | Visão semanal e janela de 6 semanas + exportação LGPD | Histórico completo de longo prazo, comparativos avançados e restauração de backup |
| **Gamificação** | XP, níveis, patentes, conquistas e skins base | Skins/chapéus extras do mascote (cosmético, sem pay-to-win) |

### Checklist pré-lançamento comercial (quando abrir para público pagante)
- [ ] Domínio próprio + envio real de e-mail transacional (`apps/api/src/auth/mailer.ts`), conforme [auditoria.md](./auditoria.md).
- [ ] Preencher placeholders jurídicos em `docs/legal/privacidade.md` e `docs/legal/termos.md` e unificar com `apps/site`.
- [ ] Modelar `plan` / `entitlements` de forma centralizada na API (reaproveitando o padrão já existente de `quotas` e `requireUser`), sem espalhar checagem de plano pelo domínio puro.
- [ ] Definir provedor de pagamento (ex.: Stripe / AbacatePay / Pix recorrente + Google Play Billing no mobile) somente após validar retenção com os primeiros usuários reais.

---

## Critério de conclusão e limpeza

Quando as fases acima estiverem concluídas (ou os itens restantes forem absorvidos pela documentação permanente):
1. Atualizar [funcionalidades.md](./funcionalidades.md) e [desenvolvimento.md](./desenvolvimento.md) com o novo estado do app.
2. **Excluir este arquivo (`docs/plano-transicao-estudos-gerais.md`).**
