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
    "Propõe uma nova campanha de estudo (concurso, ENEM, faculdade, certificação, programação, idioma ou estudo livre) com matérias, assuntos, roteiros/materiais opcionais (`note` em matérias e assuntos) e meta de horas por semana. Ao ser aceita, vira a campanha ativa e ganha uma jornada montada pelos pesos. Nada é criado agora: a proposta vai para a caixa do Oráculo e o estudante decide. Para acrescentar matérias, assuntos ou roteiros à campanha atual, use propor_alteracoes.",
  inputSchema: z.object({
    motivo: z.string().min(1).max(1000).describe("Por que propor isso, em português, curto."),
    plano: NewExamSchema,
  }),
  async run(args, { env, props }) {
    try {
      await proposalsData(createDb(env.DB), props.userId).create(
        { reason: args.motivo, payload: { kind: "exam", exam: args.plano } },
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
