# Desenvolvimento

Como o Icle funciona por dentro e como rodar o projeto. Para as regras de trabalho no código, leia [AGENTS.md](../AGENTS.md). As decisões de arquitetura ficam em [decisions/](decisions/README.md).

## Como o estudo funciona

| Conceito | No app | O que é |
| --- | --- | --- |
| Campanha (`Exam`) | Campanha | Objetivo de estudo: nome, foco/cargo opcional, instituição/banca opcional, data alvo opcional, tipo de estudo, opção de simulados e meta de horas por semana. Várias campanhas, uma ativa. |
| Matéria (`Subject`) | Atributo | Disciplina ou tema da campanha. Peso = peso direto (prioridade), `questões × pontos por questão` (opcional para provas) ou 1. |
| Assunto (`Topic`) | — | Item do conteúdo, com subassuntos. Fica estudado quando tem uma sessão. |
| Ciclo (`CycleItem`) | Jornada | Fila de blocos (matéria + minutos). Uma volta soma a meta semanal. Faltou um dia, a jornada espera. |
| Sessão (`StudySession`) | — | Registro de estudo: tipo (Teoria, Prática, Questões ou Revisão), minutos, questões/acertos opcionais e anotação. Pode ser corrigida ou excluída. |
| Revisão (`Review`) | — | Agendada no primeiro estudo de cada assunto (padrão 1, 7 e 30 dias; configurável por presets ou desligável). |
| Semana (`WeekTarget`) | — | De segunda a domingo, comparada com a meta salva no início da semana. |

O app responde a duas perguntas:

- **O que eu estudo agora?** O próximo bloco da jornada, com um assunto sugerido.
- **Como foi minha semana?** O tempo estudado contra a meta, por matéria e por dia.

## Tecnologia

Cloudflare Workers, D1 e Durable Objects. API em Hono, banco com Drizzle e auth com Better Auth. App em React 19, Vite, TanStack Router e Tailwind CSS v4. Site em Astro. App móvel com Capacitor. Monorepo com Bun e Turborepo, e testes com Vitest e Playwright.

## Executar

Requer Bun 1.4+ e Node 22+.

```bash
bun install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # e preencha BETTER_AUTH_SECRET
bun run dev     # http://localhost:5173 (aplica as migrações locais ao subir)
bun run check   # lint, typecheck e testes
```

Sem domínio de e-mail configurado, a conta é criada sem confirmação por e-mail e a recuperação de senha fica desligada.

O app móvel tem instruções próprias em [apps/mobile/README.md](../apps/mobile/README.md).

## Publicação

| Ambiente | App | Site |
| --- | --- | --- |
| Produção | https://icle-app.morzen.com.br | https://icle.morzen.com.br |
| Preview | https://icle-preview.diegommrez12.workers.dev | https://icle-site-preview.diegommrez12.workers.dev |

### Cadastro e lista de espera

A variável `SIGNUP_MODE` do `wrangler.jsonc` decide quem cria conta. Com `open` (local e preview), qualquer pessoa cria conta. Com `waitlist` (produção), o cadastro fica fechado: quem já tem conta entra, e os interessados deixam o e-mail na lista de espera (`POST /api/lista-de-espera`), pelo site ou pela tela de criar conta. O site mostra a lista quando é construído com `PUBLIC_WAITLIST=1`.

Para ler a lista:

```bash
cd apps/api
bunx wrangler d1 execute DB --remote --env production --command "select email, source, study_goal, created_at from waitlist order by created_at"
```

Para criar uma conta manualmente enquanto o cadastro estiver fechado (`SIGNUP_MODE=waitlist`):

```bash
bun run --cwd apps/api user:create -- --env production --email pessoa@exemplo.com --name "Nome"
```

Para abrir o cadastro, troque `SIGNUP_MODE` para `open` em `production`, tire o `PUBLIC_WAITLIST=1` do `deploy:production` do site e publique os dois.

### Publicação automática

Cada push na `main` que passa no CI publica a produção. Cada PR ganha uma versão de prévia. Os workflows precisam dos segredos `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
