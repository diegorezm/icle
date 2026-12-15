import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { apiFetch } from "../http";
import { groupPendingCompletions, type PendingCompletion } from "./pendingCompletions";

export const PENDING_TIMER_QUERY_KEY = ["timer", "pending"] as const;

export function usePendingCompletions() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: PENDING_TIMER_QUERY_KEY,
    queryFn: async () => {
      const res = await apiFetch("/api/timer/pending");
      if (!res.ok) throw new Error("Não deu para carregar as sessões do timer.");
      const body = (await res.json()) as { completions: PendingCompletion[] };
      return body.completions;
    },
    staleTime: 30_000,
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      ids,
      status,
    }: {
      ids: string[];
      status: "aplicada" | "descartada";
    }) => {
      const res = await apiFetch("/api/timer/pending/status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids, status }),
      });
      if (!res.ok) throw new Error("Não deu para atualizar as sessões pendentes.");
      return (await res.json()) as { updated: number };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PENDING_TIMER_QUERY_KEY });
    },
  });

  const items = useMemo(() => query.data ?? [], [query.data]);
  const groups = useMemo(() => groupPendingCompletions(items), [items]);

  return {
    items,
    groups,
    isLoading: query.isLoading,
    markStatus: (ids: string[], status: "aplicada" | "descartada") =>
      statusMutation.mutateAsync({ ids, status }),
    isUpdating: statusMutation.isPending,
  };
}
