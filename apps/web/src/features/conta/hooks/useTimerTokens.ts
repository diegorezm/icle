import { apiFetch, apiUrl } from "@global/http";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

export type TimerTokenItem = {
  id: string;
  name: string;
  tokenPrefix: string;
  lastUsedAt: number | null;
  createdAt: number;
};

const TIMER_TOKENS_KEY = ["timer", "tokens"] as const;

export function useTimerTokens() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("Pomolotl");
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [error, setError] = useState("");

  const query = useQuery({
    queryKey: TIMER_TOKENS_KEY,
    queryFn: async () => {
      const res = await apiFetch("/api/timer/tokens");
      if (!res.ok) throw new Error("Não deu para carregar os tokens de timer.");
      const body = (await res.json()) as { tokens: TimerTokenItem[] };
      return body.tokens;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (tokenName: string) => {
      const res = await apiFetch("/api/timer/tokens", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: tokenName.trim() || "Pomolotl" }),
      });
      const body = (await res.json().catch(() => null)) as
        | { token?: string; error?: string }
        | null;
      if (!res.ok || !body?.token) {
        throw new Error(body?.error ?? "Não deu para gerar o token.");
      }
      return body.token;
    },
    onSuccess: (token) => {
      setError("");
      setCreatedToken(token);
      void queryClient.invalidateQueries({ queryKey: TIMER_TOKENS_KEY });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Não deu para gerar o token.");
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiFetch(`/api/timer/tokens/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Não deu para revogar o token.");
    },
    onSuccess: () => {
      setError("");
      void queryClient.invalidateQueries({ queryKey: TIMER_TOKENS_KEY });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Não deu para revogar o token.");
    },
  });

  const webhookUrl =
    typeof window !== "undefined"
      ? new URL(apiUrl("/api/timer/completions"), window.location.origin).toString()
      : "/api/timer/completions";

  const configSnippet = createdToken
    ? `[webhook]\nurl = "${webhookUrl}"\nauthorization = "Bearer ${createdToken}"\nevents = ["focus_end"]`
    : "";

  return {
    tokens: query.data ?? [],
    isLoading: query.isLoading,
    name,
    setName,
    createdToken,
    configSnippet,
    dismissCreatedToken: () => setCreatedToken(null),
    error,
    pending: createMutation.isPending || revokeMutation.isPending,
    create: () => createMutation.mutateAsync(name),
    revoke: (id: string) => revokeMutation.mutateAsync(id),
  };
}
