import { applyScheduleChanges, ScheduleChangeSchema } from "@icle/agent-context";
import { createDb } from "@icle/db";
import { diffData, MAX_BATCH } from "@icle/sync";
import { z } from "zod";
import { loadAppData } from "../../data/proposals";
import { syncData } from "../../data/sync";
import { defineTool, text } from "../types";

const AGENDA_TABLES = ["exams", "subjects", "topics", "cycleItems", "scheduleBlocks", "userSettings"] as const;
const MAX_AGENDA_MUTATIONS = MAX_BATCH;

/**
 * Edição direta da agenda semanal via MCP.
 *
 * A agenda é uma camada leve e reversível de planejamento (não altera sessões
 * registradas, ciclo nem revisões, e blocos já concluídos são protegidos contra
 * remoção ou movimentação). Toda escrita passa por `syncData(db, userId)` com
 * `diffData` restrito a `scheduleBlocks` e notifica o `UserHub` para aparecer
 * em tempo real no app aberto.
 */
export const gerenciarAgenda = defineTool({
  name: "gerenciar_agenda",
  title: "Gerenciar agenda semanal",
  description:
    "Edita diretamente os blocos planejados na agenda semanal da campanha ativa (adiciona, move, remove ou substitui a grade pendente de até 31 dias). Blocos já concluídos são preservados. Use contexto_de_estudo antes para ver a data atual, schedule.blocks e os nomes exatos das matérias.",
  inputSchema: z.object({
    acoes: z
      .array(ScheduleChangeSchema)
      .min(1)
      .max(30)
      .describe(
        "Lista de ações na agenda: addScheduleBlock, moveScheduleBlock, removeScheduleBlock ou setWeekSchedule (horários em HH:MM múltiplos de 15 e datas em AAAA-MM-DD).",
      ),
  }),
  async run(args, { env, props }) {
    const db = createDb(env.DB);
    const before = await loadAppData(db, props.userId, AGENDA_TABLES);
    const examId = before.activeExamId;
    if (!examId || !before.exams.some((e) => e.id === examId)) {
      return text(
        "O estudante ainda não tem uma campanha de estudo ativa. Use propor_plano para sugerir a primeira campanha.",
        true,
      );
    }

    let next;
    try {
      next = applyScheduleChanges(before, examId, args.acoes);
    } catch (error) {
      return text(error instanceof Error ? error.message : "Não foi possível atualizar a agenda.", true);
    }

    const mutations = diffData(before, next.data).filter((m) => m.table === "scheduleBlocks");
    if (mutations.length > MAX_AGENDA_MUTATIONS) {
      return text(
        `Muitas alterações de agenda de uma só vez (${mutations.length}). Divida em lotes de até ${MAX_AGENDA_MUTATIONS}.`,
        true,
      );
    }
    if (mutations.length > 0) {
      const result = await syncData(db, props.userId).push(mutations);
      if (result.accepted.length > 0) {
        await env.USER_HUB.getByName(props.userId)
          .notify(result.version)
          .catch((error) => console.error("Falha ao avisar aparelhos (agenda MCP)", error));
      }
      if (result.rejected.length > 0) {
        return text(`Algumas alterações na agenda foram recusadas: ${result.rejected[0].reason}`, true);
      }
    }

    const lines = next.summaries.map((s) => `- ${s.title}: ${s.before} → ${s.after}`);
    return text(`Agenda atualizada no Icle (${mutations.length} alteração(ões) sincronizadas):\n${lines.join("\n")}`);
  },
});
