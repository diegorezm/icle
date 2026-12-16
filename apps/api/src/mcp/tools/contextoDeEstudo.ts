import { z } from "zod";
import { buildStudyContext } from "@icle/agent-context";
import { createDb } from "@icle/db";
import { loadAppData } from "../../data/proposals";
import { defineTool, text } from "../types";

/** Leitura: o retrato do estudo (StudyContext versionado, com nomes legíveis e sem ids). */
export const contextoDeEstudo = defineTool({
  name: "contexto_de_estudo",
  title: "Contexto de estudo",
  description:
    "Retrato do estudo da campanha ativa: matérias com peso, cobertura e aproveitamento (quando houver questões), jornada (ciclo), agenda semanal (schedule.blocks), últimas semanas contra a meta, revisões vencidas e sessões recentes. Use antes de propor alterações ou chamar gerenciar_agenda.",
  inputSchema: z.object({
    semanas: z.number().int().min(1).max(12).optional().describe("Quantas semanas de histórico (padrão 4)."),
    incluirAssuntos: z.boolean().optional().describe("Incluir a lista de assuntos de cada matéria (padrão sim)."),
  }),
  async run(args, { env, props }) {
    const data = await loadAppData(createDb(env.DB), props.userId);
    if (!data.activeExamId || !data.exams.some((e) => e.id === data.activeExamId))
      return text("O estudante ainda não montou uma campanha de estudo no app. Use propor_plano para sugerir o plano inicial.");
    const context = buildStudyContext(data, data.activeExamId, {
      weeks: args.semanas,
      includeTopics: args.incluirAssuntos ?? true,
    });
    return text(JSON.stringify(context));
  },
});
