import { ChangeSchema } from "@icle/agent-context";
import { createDb } from "@icle/db";
import { z } from "zod";
import { ProposalError, proposalsData } from "../../data/proposals";
import { defineTool, text } from "../types";

/**
 * Proposta: nunca altera dados. Grava uma proposta pendente na caixa do
 * Oráculo e devolve o link para o estudante revisar e aplicar no app.
 */
export const proporAlteracoes = defineTool({
  name: "propor_alteracoes",
  title: "Propor alterações",
  description:
    "Propõe alterações na campanha de estudo ativa: matéria nova com assuntos e roteiro (addSubject, com cycleMinutes para já entrar na jornada), peso (setSubjectWeight), roteiro/material da matéria (setSubjectNote), novos assuntos com roteiro/material (addTopics), roteiro/material de um assunto específico (setTopicNote), meta de horas por semana (setHoursPerWeek) ou a jornada inteira (setCycle). As alterações valem em ordem, então addTopics, setTopicNote ou setCycle podem citar itens criados antes na mesma proposta. Passe propostaId para atualizar uma proposta pendente sua em vez de criar outra. Nada é aplicado: vai para a caixa do Oráculo e o estudante decide. Use os nomes exatos do contexto_de_estudo. Para criar uma nova campanha, use propor_plano.",
  inputSchema: z.object({
    propostaId: z
      .string()
      .min(1)
      .max(80)
      .optional()
      .describe("ID de uma proposta pendente sua para atualizar em vez de criar outra."),
    motivo: z.string().min(1).max(1000).describe("Por que propor isso, em português, curto."),
    alteracoes: z.array(ChangeSchema).min(1).max(30),
  }),
  async run(args, { env, props }) {
    try {
      const store = proposalsData(createDb(env.DB), props.userId);
      const input = { reason: args.motivo, payload: { kind: "changes" as const, changes: args.alteracoes } };
      const meta = { source: "mcp" as const, author: props.clientName };
      if (args.propostaId) {
        const proposal = await store.update(args.propostaId, input, meta);
        return text(
          `Proposta ${proposal.id} atualizada na caixa do Oráculo. O estudante vai revisar e decidir em ${env.APP_URL}/oraculo. Ela expira em 7 dias.`,
        );
      }
      const proposal = await store.create(input, meta);
      return text(
        `Proposta enviada (id: ${proposal.id}) para a caixa do Oráculo. O estudante vai revisar e decidir em ${env.APP_URL}/oraculo. Ela expira em 7 dias. Para ajustar esta proposta sem criar outra, passe propostaId: "${proposal.id}".`,
      );
    } catch (error) {
      if (error instanceof ProposalError) return text(error.message, true);
      throw error;
    }
  },
});
