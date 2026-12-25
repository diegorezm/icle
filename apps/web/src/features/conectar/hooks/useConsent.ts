import { apiFetch } from "@global/http";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

export type ConsentSearch = { handle?: string };
type ConsentInfo = { cliente: string; destino: string; escopos: string[] };

const BLOCKED_PROTOCOLS = new Set(["javascript:", "data:", "vbscript:", "blob:", "file:"]);

function isSafeRedirect(target: string): boolean {
  try {
    const parsed = new URL(target);
    return !BLOCKED_PROTOCOLS.has(parsed.protocol.toLowerCase());
  } catch {
    return false;
  }
}

/** Consentimento de uma IA que quer se conectar ao Oráculo (metadados sempre validados na API). */
export function useConsent(search: ConsentSearch) {
  const [pending, setPending] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const handle = search.handle;

  const info = useQuery<ConsentInfo>({
    queryKey: ["oauth", "consent-info", handle],
    enabled: Boolean(handle),
    retry: false,
    staleTime: 60_000,
    queryFn: async () => {
      const response = await apiFetch("/oauth/consent/info", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ handle }),
      });
      const body = (await response.json().catch(() => ({}))) as Partial<ConsentInfo> & { error?: string };
      if (!response.ok || !body.cliente || !Array.isArray(body.escopos)) {
        throw new Error(body.error ?? "Esse pedido expirou. Volte para a IA e conecte de novo.");
      }
      return { cliente: body.cliente, destino: body.destino ?? "", escopos: body.escopos };
    },
  });

  const decide = async (decision: "permitir" | "recusar") => {
    if (!handle) return;
    setPending(true);
    setSubmitError("");
    try {
      const response = await apiFetch("/oauth/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ handle, decision }),
      });
      const body = (await response.json().catch(() => ({}))) as { redirectTo?: string; error?: string };
      if (!response.ok || !body.redirectTo || !isSafeRedirect(body.redirectTo)) {
        throw new Error(body.error ?? "Não deu certo. Volte para a IA e tente de novo.");
      }
      // A volta é para o endereço da IA, fora do app.
      window.location.assign(body.redirectTo);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Não deu certo.");
      setPending(false);
    }
  };

  const scopes = info.data?.escopos ?? [];
  return {
    valid: Boolean(handle) && !info.isError,
    loading: Boolean(handle) && info.isPending,
    client: info.data?.cliente ?? "Uma IA",
    destination: info.data?.destino || undefined,
    canRead: scopes.includes("estudo:ler"),
    canPropose: scopes.includes("estudo:propor"),
    pending,
    error: submitError || (info.error instanceof Error ? info.error.message : ""),
    allow: () => decide("permitir"),
    deny: () => decide("recusar"),
  };
}
