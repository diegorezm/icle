/** Endereço do app, definido no build (`PUBLIC_APP_URL`). */
export const APP = import.meta.env.PUBLIC_APP_URL ?? "https://icle-preview.diegommrez12.workers.dev";

/** Lista de espera ativa por padrão até o lançamento (`PUBLIC_WAITLIST=0` libera o cadastro). */
export const waitlist = import.meta.env.PUBLIC_WAITLIST !== "0";

/** O app abre direto em criar conta ou entrar conforme o parâmetro. */
export const appUrl = (conta: "criar" | "entrar") => `${APP}/?conta=${conta}`;

/** Destino do convite principal: a lista de espera ou criar conta. */
export const ctaUrl = waitlist ? "/#lista" : appUrl("criar");

/** Origem da API de lista de espera (vazio = mesma origem, /api/lista-de-espera). */
export const waitlistApi = import.meta.env.PUBLIC_WAITLIST_API ?? "";

/** Texto único da ação principal em toda a página. */
export const primaryAction = waitlist ? "Entrar na lista" : "Criar conta grátis";
