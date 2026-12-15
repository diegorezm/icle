import { createDb } from "@icle/db";
import { z } from "zod";
import { proposalsData } from "../../data/proposals";
import { defineTool, text } from "../types";

/** Leitura: lista as propostas ainda pendentes criadas por este cliente MCP. */
export const listarPropostas = defineTool({
  name: "listar_propostas",
  title: "Listar propostas pendentes",
  description:
    "Lista as propostas pendentes enviadas por este cliente para a caixa do Oráculo (com id, tipo, motivo e conteúdo). Use quando precisar descobrir o propostaId para atualizar uma proposta já enviada em vez de criar outra.",
  inputSchema: z.object({}),
  async run(_args, { env, props }) {
    const list = await proposalsData(createDb(env.DB), props.userId).pendingByAuthor("mcp", props.clientName);
    if (!list.length) return text("Nenhuma proposta pendente sua na caixa do Oráculo.");
    return text(
      JSON.stringify(
        list.map((p) => ({
          id: p.id,
          kind: p.payload.kind,
          reason: p.reason,
          createdAt: p.createdAt,
          expiresAt: p.expiresAt,
          payload: p.payload,
        })),
      ),
    );
  },
});
