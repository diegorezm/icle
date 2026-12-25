import { AuthorizationError, type OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { Hono } from "hono";
import { z } from "zod";
import { createAuth } from "../auth/auth";
import type { AppContext, AppEnv } from "../env";
import { rateLimit } from "../http/rateLimit";
import { requireUser } from "../http/session";
import { requireConsent } from "../legal/routes";
import { jsonBody } from "../http/validate";

/** Escopos que uma IA pode pedir. Ler o contexto e propor (ou organizar agenda pendente). */
export const SCOPES = ["estudo:ler", "estudo:propor"] as const;
const FALLBACK_UNKNOWN_SCOPES = ["estudo:ler"] as const;
const CONSENT_UI_TTL_SECONDS = 600;

const allowedScopes = (requested: string[]) => {
  if (requested.length === 0) return [...SCOPES];
  const valid = requested.filter((s) => (SCOPES as readonly string[]).includes(s));
  return valid.length ? valid : [...FALLBACK_UNKNOWN_SCOPES];
};

const helpers = (env: AppEnv) => (env as AppEnv & { OAUTH_PROVIDER: OAuthHelpers }).OAUTH_PROVIDER;

async function consentMetaKey(handle: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(handle));
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `consent_ui:${hex}`;
}

type StoredConsentMeta = {
  userId: string;
  cliente: string;
  destino: string;
  escopos: string[];
};

async function sessionUser(env: AppEnv, request: Request, waitUntil: (p: Promise<unknown>) => void) {
  const session = await createAuth(env, waitUntil).api.getSession({ headers: request.headers });
  return session?.user ?? null;
}

const withHeaders = (response: Response, headers: Headers, options?: { stripLocation?: boolean }) => {
  const out = new Response(response.body, response);
  headers.forEach((value, key) => {
    if (options?.stripLocation && key.toLowerCase() === "location") return;
    out.headers.append(key, value);
  });
  return out;
};

/**
 * Autorização OAuth do Oráculo com o login do próprio app. `/authorize`
 * exige sessão primeiro (evita fetch CIMD anônimo), valida o pedido, salva
 * os metadados de exibição no KV ligados ao `handle` e manda para `/conectar-ia#handle=...`.
 */
export const oauthRoutes = new Hono<AppContext>()
  .get("/authorize", async (c) => {
    const url = new URL(c.req.url);
    const user = await sessionUser(c.env, c.req.raw, (p) => c.executionCtx.waitUntil(p));
    if (!user) return c.redirect(`/entrar?volta=${encodeURIComponent(url.pathname + url.search)}`, 302);

    const oauth = helpers(c.env);
    let authRequest;
    try {
      authRequest = await oauth.parseAuthRequest(c.req.raw);
    } catch (error) {
      if (error instanceof AuthorizationError && error.redirectTo) return c.redirect(error.redirectTo, 302);
      return c.text("Pedido de autorização inválido.", 400);
    }

    const consent = await oauth.describeConsent(authRequest);
    const { handle, headers } = await oauth.beginConsent(authRequest);
    const meta: StoredConsentMeta = {
      userId: user.id,
      cliente: consent.clientName || "Aplicativo de IA",
      destino: consent.clientDomain ?? consent.redirectHost,
      escopos: allowedScopes(authRequest.scope),
    };
    await c.env.OAUTH_KV.put(await consentMetaKey(handle), JSON.stringify(meta), {
      expirationTtl: CONSENT_UI_TTL_SECONDS,
    });
    const hashParams = new URLSearchParams({ handle });
    return withHeaders(c.redirect(`/conectar-ia#${hashParams}`, 302), headers);
  })
  .post(
    "/oauth/consent/info",
    rateLimit("AUTH_LIMITER", (c) => `consent-info:${c.req.header("cf-connecting-ip") ?? "local"}`),
    jsonBody(z.object({ handle: z.string().min(1).max(500) }), "Pedido inválido."),
    async (c) => {
      const user = await sessionUser(c.env, c.req.raw, (p) => c.executionCtx.waitUntil(p));
      if (!user) return c.json({ error: "Entre na sua conta para continuar." }, 401);
      const { handle } = c.req.valid("json");
      const raw = await c.env.OAUTH_KV.get(await consentMetaKey(handle));
      if (!raw)
        return c.json({ error: "Esse pedido expirou. Volte para a IA e conecte de novo." }, 400);
      const meta = JSON.parse(raw) as StoredConsentMeta;
      if (meta.userId !== user.id)
        return c.json({ error: "Esse pedido não pertence à sua conta." }, 403);
      return c.json(
        { cliente: meta.cliente, destino: meta.destino, escopos: meta.escopos },
        200,
        { "cache-control": "no-store" },
      );
    },
  )
  .post(
    "/oauth/consent",
    rateLimit("AUTH_LIMITER", (c) => `consent:${c.req.header("cf-connecting-ip") ?? "local"}`),
    jsonBody(
      z.object({ handle: z.string().min(1).max(500), decision: z.enum(["permitir", "recusar"]) }),
      "Pedido inválido.",
    ),
    async (c) => {
      const body = c.req.valid("json");
      const user = await sessionUser(c.env, c.req.raw, (p) => c.executionCtx.waitUntil(p));
      if (!user) return c.json({ error: "Entre na sua conta para continuar." }, 401);
      const oauth = helpers(c.env);
      const metaKey = await consentMetaKey(body.handle);
      try {
        if (body.decision === "recusar") {
          const denied = await oauth.denyConsent(c.req.raw, body.handle);
          await c.env.OAUTH_KV.delete(metaKey).catch(() => undefined);
          return withHeaders(c.json({ redirectTo: denied.redirectTo }), denied.headers, {
            stripLocation: true,
          });
        }
        const approved = await oauth.approveConsent(c.req.raw, body.handle);
        await c.env.OAUTH_KV.delete(metaKey).catch(() => undefined);
        const client = await oauth.describeConsent(approved.request);
        const { redirectTo } = await oauth.completeAuthorization({
          request: approved.request,
          userId: user.id,
          scope: allowedScopes(approved.request.scope),
          metadata: { clientName: client.clientName, createdAt: Date.now() },
          props: { userId: user.id, clientName: client.clientName || "IA" },
        });
        return withHeaders(c.json({ redirectTo }), approved.headers, { stripLocation: true });
      } catch (error) {
        if (error instanceof AuthorizationError)
          return c.json({ error: "Esse pedido expirou. Volte para a IA e conecte de novo." }, 400);
        throw error;
      }
    },
  );

/** Conexões de IA do estudante: listar e revogar (nas configurações do Oráculo). */
export const connectionRoutes = new Hono<AppContext>()
  .use(requireUser, rateLimit("API_LIMITER", (c) => c.get("userId")))
  .get("/", requireConsent, async (c) => {
    const grants = await helpers(c.env).listUserGrants(c.get("userId"), { limit: 50 });
    return c.json({
      connections: grants.items.map((grant) => ({
        id: grant.id,
        name: (grant.metadata as { clientName?: string })?.clientName ?? "IA",
        scope: grant.scope,
        createdAt: (grant.metadata as { createdAt?: number })?.createdAt ?? null,
      })),
    });
  })
  // Revogar acesso continua disponível mesmo sem aceitar novos termos.
  .delete("/:id", async (c) => {
    await helpers(c.env).revokeGrant(c.req.param("id"), c.get("userId"));
    return c.json({ ok: true });
  });
