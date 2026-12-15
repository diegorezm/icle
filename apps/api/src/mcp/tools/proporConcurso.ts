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
    "Alias compatível de propor_plano: propõe uma nova campanha de estudo (concurso, curso, certificação ou estudo livre) com matérias, assuntos e meta semanal. Prefira propor_plano em integrações novas.",
  inputSchema: z.object({
    motivo: z.string().min(1).max(1000).describe("Por que propor isso, em português, curto."),
    concurso: NewExamSchema,
  }),
  async run(args, { env, props }) {
    try {
      await proposalsData(createDb(env.DB), props.userId).create(
        { reason: args.motivo, payload: { kind: "exam", exam: args.concurso } },
        { source: "mcp", author: props.clientName },
      );
      return text(
        `Proposta de campanha enviada para a caixa do Oráculo. O estudante vai revisar e decidir em ${env.APP_URL}/oraculo. Ela expira em 7 dias.`,
      );
    } catch (error) {
      if (error instanceof ProposalError) return text(error.message, true);
      throw error;
    }
  },
});
