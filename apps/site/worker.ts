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

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

async function captchaOk(secret: string | undefined, token: string | null, ip: string): Promise<boolean> {
  if (!secret) return true;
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
      return json({ turnstileSiteKey: env.TURNSTILE_SITE_KEY || null });
    }

    if (url.pathname === "/api/lista-de-espera") {
      if (request.method !== "POST") return json({ error: "Método não permitido." }, 405);

      let payload: { email?: unknown; source?: unknown; studyGoal?: unknown };
      try {
        payload = (await request.json()) as { email?: unknown; source?: unknown; studyGoal?: unknown };
      } catch {
        return json({ error: "Confira o e-mail." }, 400);
      }

      const rawEmail = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
      if (!rawEmail || rawEmail.length > 254 || !EMAIL_RE.test(rawEmail)) {
        return json({ error: "Confira o e-mail." }, 400);
      }

      const source = payload.source === "app" ? "app" : "site";
      const studyGoal =
        typeof payload.studyGoal === "string" ? payload.studyGoal.trim().slice(0, 120) || null : null;
      const ip = request.headers.get("cf-connecting-ip") ?? "";
      const token = request.headers.get("x-captcha-response");
      if (!(await captchaOk(env.TURNSTILE_SECRET_KEY, token, ip))) {
        return json({ error: "Confirme que você não é um robô." }, 400);
      }

      const now = Date.now();
      try {
        await env.DB.prepare(
          "INSERT INTO waitlist (email, source, study_goal, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING",
        )
          .bind(rawEmail, source, studyGoal, now)
          .run();
      } catch {
        // Fallback caso o banco remoto ainda não tenha recebido a coluna study_goal.
        try {
          await env.DB.prepare(
            "INSERT INTO waitlist (email, source, created_at) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING",
          )
            .bind(rawEmail, source, now)
            .run();
        } catch {
          return json({ error: "Não foi possível salvar agora. Tente de novo." }, 500);
        }
      }

      return json({ ok: true });
    }

    return env.ASSETS.fetch(request);
  },
};
