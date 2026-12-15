import { NewExamSchema } from "@icle/agent-context";
import { createDb } from "@icle/db";
import { z } from "zod";
import { ProposalError, proposalsData } from "../../data/proposals";
import { defineTool, text } from "../types";

/**
 * Alias de compatibilidade para `propor_plano`, mantendo clientes MCP antigos
 * funcionando sem quebra.
 */
export const proporConcurso = defineTool({
  name: "propor_concurso",
  title: "Propor campanha de estudo (alias)",
  description:
    "Alias compatível de propor_plano: propõe uma nova campanha de estudo (concurso, curso, certificação ou estudo livre) com matérias, assuntos e meta semanal. Passe propostaId para atualizar uma proposta pendente sua. Prefira propor_plano em integrações novas.",
  inputSchema: z.object({
    propostaId: z
      .string()
      .min(1)
      .max(80)
      .optional()
      .describe("ID de uma proposta pendente sua para atualizar em vez de criar outra."),
    motivo: z.string().min(1).max(1000).describe("Por que propor isso, em português, curto."),
    concurso: NewExamSchema,
  }),
  async run(args, { env, props }) {
    try {
      const store = proposalsData(createDb(env.DB), props.userId);
      const input = { reason: args.motivo, payload: { kind: "exam" as const, exam: args.concurso } };
      const meta = { source: "mcp" as const, author: props.clientName };
      if (args.propostaId) {
        const proposal = await store.update(args.propostaId, input, meta);
        return text(
          `Proposta de campanha ${proposal.id} atualizada na caixa do Oráculo. O estudante vai revisar e decidir em ${env.APP_URL}/oraculo. Ela expira em 7 dias.`,
        );
      }
      const proposal = await store.create(input, meta);
      return text(
        `Proposta de campanha enviada (id: ${proposal.id}) para a caixa do Oráculo. O estudante vai revisar e decidir em ${env.APP_URL}/oraculo. Ela expira em 7 dias. Para ajustar esta proposta sem criar outra, passe propostaId: "${proposal.id}".`,
      );
    } catch (error) {
      if (error instanceof ProposalError) return text(error.message, true);
      throw error;
    }
  },
});
