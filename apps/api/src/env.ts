/**
 * Bindings gerados por `wrangler types` mais os segredos do Google, que só
 * existem quando configurados. Ao configurar, acrescente-os em
 * `secrets.required` no wrangler.jsonc.
 */
export type AppEnv = Env & {
  TURNSTILE_SECRET_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
};

export type AppContext = {
  Bindings: AppEnv;
  Variables: { userId: string };
};

export const googleEnabled = (env: AppEnv) =>
  Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

/**
 * Sem domínio, os e-mails só vão para o log (EMAIL_MODE=log). Nesse caso o
 * cadastro não exige confirmação e a recuperação de senha fica desligada.
 */
/**
 * Com SIGNUP_MODE=waitlist, ninguém cria conta: quem já tem conta entra, e
 * os interessados deixam o e-mail na lista de espera.
 */
export const signupOpen = (env: AppEnv) => (env.SIGNUP_MODE as string) !== "waitlist";

export const emailEnabled = (env: AppEnv) => (env.EMAIL_MODE as string) !== "log";

/**
 * Origens do app nativo (WebView do Capacitor). Nelas não há cookie de mesma
 * origem: o app usa o token bearer, e a API libera CORS só para elas.
 */
export const NATIVE_ORIGINS = ["https://localhost", "capacitor://localhost"];

/** Origens confiáveis do app (incluindo aliases `pr-<N>-<host>` em preview). */
export function trustedOriginsFor(env: AppEnv): string[] {
  const origins = [env.APP_URL, ...env.EXTRA_ORIGINS.split(",").filter(Boolean), ...NATIVE_ORIGINS];
  try {
    const url = new URL(env.APP_URL);
    if (url.hostname.includes("-preview.")) origins.push(`${url.protocol}//pr-*-${url.host}`);
  } catch {
    // APP_URL inválido: ignora wildcard.
  }
  return origins;
}

/** Confere se um cabeçalho `Origin` pertence ao app (exato ou alias de PR em preview). */
export function isAllowedOrigin(origin: string, env: AppEnv): boolean {
  const exact = [env.APP_URL, ...env.EXTRA_ORIGINS.split(",").filter(Boolean), ...NATIVE_ORIGINS];
  if (exact.includes(origin)) return true;
  try {
    const appUrl = new URL(env.APP_URL);
    if (!appUrl.hostname.includes("-preview.")) return false;
    const reqUrl = new URL(origin);
    if (reqUrl.protocol !== appUrl.protocol || reqUrl.port !== appUrl.port) return false;
    const prefix = reqUrl.hostname.slice(0, reqUrl.hostname.length - appUrl.hostname.length);
    return reqUrl.hostname.endsWith(`-${appUrl.hostname}`) && /^pr-\d+-$/.test(prefix);
  } catch {
    return false;
  }
}
