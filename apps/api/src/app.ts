import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { createDb, user } from "@icle/db";
import { eq } from "drizzle-orm";
import { createAuth } from "./auth/auth";
import { userData } from "./data/access";
import { type AppContext, emailEnabled, googleEnabled, NATIVE_ORIGINS, signupOpen } from "./env";
import { clientIp, rateLimit } from "./http/rateLimit";
import { exportRoutes } from "./http/exportRoutes";
import { proposalRoutes } from "./http/proposalRoutes";
import { requireUser } from "./http/session";
import { waitlistRoutes } from "./http/waitlistRoutes";
import { connectionRoutes } from "./mcp/oauth";
import { acceptancesData } from "./legal/acceptances";
import { legalRoutes } from "./legal/routes";
import { pushRoutes } from "./push/routes";
import { syncRoutes } from "./sync/routes";

const app = new Hono<AppContext>().basePath("/api");

// A resposta 101 do WebSocket tem cabeçalhos imutáveis; só pula nela.
const headers = secureHeaders();
const PUBLIC_CACHEABLE_GET = new Set(["/api/config", "/api/legal"]);
app.use("*", async (c, next) => {
  if (c.req.path === "/api/sync/ws" && c.req.header("upgrade")?.toLowerCase() === "websocket") {
    return next();
  }
  await headers(c, next);
  if (
    !(c.req.method === "GET" && PUBLIC_CACHEABLE_GET.has(c.req.path)) &&
    !c.res.headers.has("cache-control")
  ) {
    c.res.headers.set("cache-control", "no-store");
  }
});

const PUBLIC_SITE_PATHS = new Set(["/api/config", "/api/lista-de-espera"]);
const nativeCors = cors({
  origin: (o) => (NATIVE_ORIGINS.includes(o) ? o : null),
  allowHeaders: ["authorization", "content-type", "x-captcha-response"],
  exposeHeaders: ["set-auth-token"],
  // O cliente do Better Auth manda `credentials: include`; sem isso o
  // navegador da WebView bloqueia a resposta.
  credentials: true,
  allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
  maxAge: 600,
});

// O site de divulgação só lê /api/config e envia /api/lista-de-espera (sem
// credenciais). O app nativo (WebView) chama a API inteira com bearer/cookie.
app.use("*", (c, next) => {
  const origin = c.req.header("origin");
  if (origin && origin === c.env.SITE_URL && PUBLIC_SITE_PATHS.has(c.req.path)) {
    return cors({
      origin: c.env.SITE_URL,
      allowHeaders: ["content-type", "x-captcha-response"],
      credentials: false,
      allowMethods: ["GET", "POST", "OPTIONS"],
      maxAge: 600,
    })(c, next);
  }
  return nativeCors(c, next);
});

const SMALL_BODY_LIMIT = bodyLimit({
  maxSize: 64 * 1024,
  onError: (c) => c.json({ error: "Pedido grande demais." }, 413),
});
const EMAIL_RATE_LIMIT_PATHS = new Set([
  "/api/auth/sign-in/email",
  "/api/auth/request-password-reset",
  "/api/auth/send-verification-email",
]);

app.use("/auth/*", SMALL_BODY_LIMIT, async (c, next) => {
  if (c.req.method !== "POST") {
    const byIp = await c.env.API_LIMITER.limit({ key: `auth-get:${clientIp(c)}` });
    if (!byIp.success)
      return c.json({ error: "Muitas tentativas. Espere um minuto e tente de novo." }, 429);
    return next();
  }
  const byIp = await c.env.AUTH_LIMITER.limit({ key: `${clientIp(c)}:${c.req.path}` });
  if (!byIp.success)
    return c.json({ error: "Muitas tentativas. Espere um minuto e tente de novo." }, 429);
  if (EMAIL_RATE_LIMIT_PATHS.has(c.req.path)) {
    const body = (await c.req.raw
      .clone()
      .json()
      .catch(() => null)) as { email?: unknown } | null;
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (email) {
      const byEmail = await c.env.AUTH_LIMITER.limit({ key: `${c.req.path}:${email}` });
      if (!byEmail.success)
        return c.json({ error: "Muitas tentativas. Espere um minuto e tente de novo." }, 429);
    }
  }
  return next();
});
app.use("/push/*", SMALL_BODY_LIMIT);
app.use("/legal/*", SMALL_BODY_LIMIT);
app.use("/lista-de-espera", SMALL_BODY_LIMIT);
app.on(["GET", "POST"], "/auth/*", (c) =>
  createAuth(c.env, (promise) => c.executionCtx.waitUntil(promise)).handler(c.req.raw),
);

app.use("/me", requireUser, rateLimit("API_LIMITER", (c) => c.get("userId")));

const routes = app
  .route("/sync", syncRoutes)
  .route("/proposals", proposalRoutes)
  .route("/export", exportRoutes)
  .route("/push", pushRoutes)
  .route("/oraculo/conexoes", connectionRoutes)
  .route("/lista-de-espera", waitlistRoutes)
  .route("/legal", legalRoutes)
  .get("/health", rateLimit("API_LIMITER", (c) => `health:${clientIp(c)}`), async (c) => {
    try {
      await c.env.DB.prepare("SELECT 1").first();
      return c.json({ ok: true });
    } catch (error) {
      console.error("Healthcheck D1 falhou", error);
      return c.json({ ok: false }, 503);
    }
  })
  /** O que a tela de login precisa saber antes de existir sessão. */
  .get("/config", (c) =>
    c.json({
      turnstileSiteKey: c.env.TURNSTILE_SECRET_KEY ? c.env.TURNSTILE_SITE_KEY || null : null,
      googleEnabled: googleEnabled(c.env),
      emailEnabled: emailEnabled(c.env),
      signupOpen: signupOpen(c.env),
      vapidPublicKey: c.env.VAPID_PRIVATE_KEY ? c.env.VAPID_PUBLIC_KEY : null,
    }),
  )
  .get("/me", async (c) => {
    const db = createDb(c.env.DB);
    const userId = c.get("userId");
    const [[profile], [settings], legalPending] = await Promise.all([
      db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(eq(user.id, userId)),
      userData(db, userId).active("userSettings"),
      acceptancesData(db, userId).pending(),
    ]);
    return c.json({ user: profile, activeExamId: settings?.activeExamId ?? null, legalPending });
  });

routes.notFound((c) => c.json({ error: "Rota não encontrada." }, 404));
routes.onError((error, c) => {
  console.error(
    JSON.stringify({
      level: "error",
      requestId: c.req.header("cf-ray") ?? null,
      method: c.req.method,
      path: c.req.path,
      userId: c.get("userId") ?? null,
      message: error instanceof Error ? error.message : String(error),
    }),
  );
  return c.json({ error: "Algo deu errado do nosso lado. Tente de novo." }, 500);
});

/** Tipo das rotas para o cliente tipado (`hc`) do app web. */
export type ApiRoutes = typeof routes;
export { routes };
