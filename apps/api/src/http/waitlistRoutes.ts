import { Hono } from "hono";
import { z } from "zod";
import { createDb, waitlist } from "@icle/db";
import type { AppContext } from "../env";
import { clientIp, rateLimit } from "./rateLimit";
import { jsonBody } from "./validate";

const EntrySchema = z.object({
  email: z.email().max(254),
  source: z.enum(["site", "app"]).default("site"),
  studyGoal: z.string().trim().max(120).optional(),
});

/** Confere o token do Turnstile na Cloudflare. Sem segredo, não há captcha. */
async function captchaOk(secret: string | undefined, token: string | undefined, ip: string) {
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
  } catch (error) {
    console.error("Falha ao validar Turnstile", error);
    return false;
  }
}

/**
 * Lista de espera, pública (o site de divulgação e a tela de cadastro usam).
 * A resposta é a mesma para e-mail novo ou repetido, para não revelar quem
 * já está na lista.
 */
export const waitlistRoutes = new Hono<AppContext>()
  .use(rateLimit("AUTH_LIMITER", (c) => `${clientIp(c)}:lista-de-espera`))
  .post("/", jsonBody(EntrySchema, "Confira o e-mail."), async (c) => {
    const parsed = c.req.valid("json");
    const token = c.req.header("x-captcha-response");
    if (!(await captchaOk(c.env.TURNSTILE_SECRET_KEY, token, clientIp(c))))
      return c.json({ error: "Confirme que você não é um robô." }, 400);
    await createDb(c.env.DB)
      .insert(waitlist)
      .values({
        email: parsed.email.trim().toLowerCase(),
        source: parsed.source,
        studyGoal: parsed.studyGoal || null,
        createdAt: Date.now(),
      })
      .onConflictDoNothing();
    return c.json({ ok: true });
  });
