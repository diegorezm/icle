interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface RateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  WAITLIST_LIMITER?: RateLimit;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 4_096;

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

async function captchaOk(
  siteKey: string | undefined,
  secret: string | undefined,
  token: string | null,
  ip: string,
): Promise<boolean> {
  // Se o site key estiver configurado sem secret, falha fechado para nunca pular captcha por erro de deploy.
  if (!secret) return !siteKey;
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/config" && request.method === "GET") {
      return json({
        turnstileSiteKey: env.TURNSTILE_SECRET_KEY ? env.TURNSTILE_SITE_KEY || null : null,
      });
    }

    if (url.pathname === "/api/lista-de-espera") {
      if (request.method !== "POST") return json({ error: "Método não permitido." }, 405);

      const ip = request.headers.get("cf-connecting-ip") ?? "local";
      if (env.WAITLIST_LIMITER) {
        const { success } = await env.WAITLIST_LIMITER.limit({ key: `waitlist:${ip}` });
        if (!success) return json({ error: "Muitas tentativas. Espere um minuto e tente de novo." }, 429);
      }

      const contentLength = Number(request.headers.get("content-length") ?? "0");
      if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
        return json({ error: "Pedido grande demais." }, 413);
      }

      let rawBody: string;
      try {
        rawBody = await request.text();
      } catch {
        return json({ error: "Confira o e-mail." }, 400);
      }
      if (rawBody.length > MAX_BODY_BYTES) {
        return json({ error: "Pedido grande demais." }, 413);
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        return json({ error: "Confira o e-mail." }, 400);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return json({ error: "Confira o e-mail." }, 400);
      }
      const payload = parsed as { email?: unknown; source?: unknown; studyGoal?: unknown };

      const rawEmail = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
      if (!rawEmail || rawEmail.length > 254 || !EMAIL_RE.test(rawEmail)) {
        return json({ error: "Confira o e-mail." }, 400);
      }

      const source = payload.source === "app" ? "app" : "site";
      const studyGoal =
        typeof payload.studyGoal === "string" ? payload.studyGoal.trim().slice(0, 120) || null : null;
      const token = request.headers.get("x-captcha-response");
      if (!(await captchaOk(env.TURNSTILE_SITE_KEY, env.TURNSTILE_SECRET_KEY, token, ip))) {
        return json({ error: "Confirme que você não é um robô." }, 400);
      }

      const now = Date.now();
      try {
        await env.DB.prepare(
          "INSERT INTO waitlist (email, source, study_goal, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING",
        )
          .bind(rawEmail, source, studyGoal, now)
          .run();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!message.includes("study_goal")) {
          console.error("Falha ao salvar lista de espera", { message });
          return json({ error: "Não foi possível salvar agora. Tente de novo." }, 500);
        }
        // Fallback só se o banco remoto ainda não recebeu a coluna study_goal.
        try {
          await env.DB.prepare(
            "INSERT INTO waitlist (email, source, created_at) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING",
          )
            .bind(rawEmail, source, now)
            .run();
        } catch (fallbackError) {
          console.error("Falha no fallback da lista de espera", {
            message: fallbackError instanceof Error ? fallbackError.message : String(fallbackError),
          });
          return json({ error: "Não foi possível salvar agora. Tente de novo." }, 500);
        }
      }

      return json({ ok: true });
    }

    return env.ASSETS.fetch(request);
  },
};
