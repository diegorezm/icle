import { createAuthClient } from "better-auth/react";
import { platform } from "@platform/index";
import { apiOrigin, saveSessionToken, sessionToken } from "./http";
import { queryClient } from "./query";
import { timerStore } from "./timer/timerStore";

/**
 * Cliente de auth. Na web, a sessão vive em cookie HttpOnly da mesma origem.
 * No app nativo, o login devolve um token (`set-auth-token`) que vai salvo no
 * armazenamento seguro e segue como bearer.
 */
export const authClient = createAuthClient({
  ...(apiOrigin ? { baseURL: apiOrigin } : {}),
  fetchOptions: {
    auth: { type: "Bearer", token: () => sessionToken() ?? "" },
    onSuccess: async (context) => {
      const token = context.response.headers.get("set-auth-token");
      if (token) await saveSessionToken(token);
    },
  },
});

/** Sai da conta e esquece o token, a sessão em cache, aceite pendente e o cronômetro do aparelho. */
export async function signOut(userId?: string) {
  try {
    await authClient.signOut();
  } finally {
    timerStore.set(null);
    platform.preferences.remove("sessao_offline");
    platform.preferences.remove("aceite-no-cadastro");
    await saveSessionToken(null);
    if (userId) await platform.clearSyncStorage(userId).catch(() => undefined);
    queryClient.clear();
  }
}

export const useSession = authClient.useSession;

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha não conferem.",
  EMAIL_NOT_VERIFIED: "Confirme seu e-mail antes de entrar. Mandamos um link novo.",
  USER_ALREADY_EXISTS: "Já existe uma conta com esse e-mail. Que tal entrar?",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com esse e-mail. Que tal entrar?",
  PASSWORD_TOO_SHORT: "A senha precisa de pelo menos 8 caracteres.",
  PASSWORD_TOO_LONG: "Essa senha é longa demais.",
  INVALID_EMAIL: "Esse e-mail não parece válido.",
  INVALID_TOKEN: "Esse link expirou ou já foi usado. Peça um novo.",
  INVALID_PASSWORD: "Senha incorreta.",
  MISSING_RESPONSE: "Confirme que você não é um robô.",
  VERIFICATION_FAILED: "Não conseguimos confirmar que você não é um robô. Tente de novo.",
};

/** Mensagem amigável para um erro do Better Auth. */
export function authErrorMessage(error: { code?: string; status?: number } | null | undefined) {
  if (!error) return "";
  if (error.code && messages[error.code]) return messages[error.code];
  if (error.status === 429) return "Muitas tentativas. Espere um minuto e tente de novo.";
  return "Não deu certo agora. Confira a conexão e tente de novo.";
}
