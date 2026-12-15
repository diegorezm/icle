import { NewExamSchema } from "@icle/agent-context";
import { createDb } from "@icle/db";
import { z } from "zod";
import { ProposalError, proposalsData } from "../../data/proposals";
import { defineTool, text } from "../types";

/**
 * Proposta de uma campanha de estudo nova (concurso, vestibular, faculdade,
 * certificação, idioma, programação ou estudo livre). Nunca altera dados
 * direto: o estudante confere a prévia na caixa do Oráculo e decide.
 */
export const proporPlano = defineTool({
  name: "propor_plano",
  title: "Propor nova campanha de estudo",
  description:
    "Propõe uma nova campanha de estudo (concurso, ENEM, faculdade, certificação, programação, idioma ou estudo livre) com matérias, assuntos, roteiros/materiais opcionais (`note` em matérias e assuntos) e meta de horas por semana. Ao ser aceita, vira a campanha ativa e ganha uma jornada montada pelos pesos. Passe propostaId para atualizar uma proposta pendente sua em vez de criar outra. Nada é criado agora: a proposta vai para a caixa do Oráculo e o estudante decide. Para acrescentar matérias, assuntos ou roteiros à campanha atual, use propor_alteracoes.",
  inputSchema: z.object({
    propostaId: z
      .string()
      .min(1)
      .max(80)
      .optional()
      .describe("ID de uma proposta pendente sua para atualizar em vez de criar outra."),
    motivo: z.string().min(1).max(1000).describe("Por que propor isso, em português, curto."),
    plano: NewExamSchema,
  }),
  async run(args, { env, props }) {
    try {
      const store = proposalsData(createDb(env.DB), props.userId);
      const input = { reason: args.motivo, payload: { kind: "exam" as const, exam: args.plano } };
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
