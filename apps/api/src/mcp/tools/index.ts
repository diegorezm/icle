import type { McpTool } from "../types";
import { contextoDeEstudo } from "./contextoDeEstudo";
import { listarPropostas } from "./listarPropostas";
import { proporAlteracoes } from "./proporAlteracoes";
import { proporConcurso } from "./proporConcurso";
import { proporPlano } from "./proporPlano";

/** Registro das ferramentas do Oráculo, com o escopo que cada uma exige. */
export const TOOLS: { tool: McpTool; scope: "estudo:ler" | "estudo:propor" }[] = [
  { tool: contextoDeEstudo, scope: "estudo:ler" },
  { tool: listarPropostas, scope: "estudo:ler" },
  { tool: proporAlteracoes, scope: "estudo:propor" },
  { tool: proporPlano, scope: "estudo:propor" },
  { tool: proporConcurso, scope: "estudo:propor" },
];
