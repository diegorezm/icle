import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lê os tokens de todos os temas diretamente de theme.css para garantir WCAG AA em todos.
const css = readFileSync(new URL("../src/theme.css", import.meta.url), "utf8");

function extractBlock(marker: string): Record<string, string> {
  const start = css.indexOf(marker);
  if (start === -1) throw new Error(`Bloco ${marker} não encontrado`);
  const braceOpen = css.indexOf("{", start);
  let depth = 0;
  let end = -1;
  for (let i = braceOpen; i < css.length; i += 1) {
    if (css[i] === "{") depth += 1;
    else if (css[i] === "}") {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end === -1) throw new Error(`Bloco ${marker} não fechado`);
  const body = css.slice(braceOpen + 1, end);
  const tokens: Record<string, string> = {};
  for (const match of body.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)) {
    tokens[match[1]] = match[2];
  }
  return tokens;
}

const baseTokens = extractBlock("@theme");
const THEME_BLOCKS: { id: string; tokens: Record<string, string> }[] = [
  { id: "bosque", tokens: baseTokens },
  { id: "amanhecer", tokens: { ...baseTokens, ...extractBlock(':root[data-theme="amanhecer"]') } },
  { id: "corujao", tokens: { ...baseTokens, ...extractBlock(':root[data-theme="corujao"]') } },
  { id: "outono", tokens: { ...baseTokens, ...extractBlock(':root[data-theme="outono"]') } },
];

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (tokens: Record<string, string>, a: string, b: string) => {
  const hexA = tokens[a];
  const hexB = tokens[b];
  if (!hexA || !hexB) throw new Error(`Token ausente: ${a} ou ${b}`);
  const [x, y] = [luminance(hexA), luminance(hexB)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const textPairs: [string, string][] = [
  ["ink", "paper"],
  ["ink-muted", "paper"],
  ["ink-muted", "paper-sunken"],
  ["paper-raised", "teal-strong"],
  ["paper-raised", "maroon"],
  ["ink", "gold"],
  ["green-strong", "card-done"],
  ["rose-strong", "paper"],
  ["ink", "paper-raised"],
];

const largeTextPairs: [string, string][] = Array.from({ length: 8 }, (_, i) => [
  "ink",
  `subject-${i + 1}`,
]);

describe.each(THEME_BLOCKS)("contraste WCAG AA — tema $id", ({ tokens }) => {
  it.each(textPairs)("%s sobre %s chega a 4,5", (fg, bg) => {
    expect(contrast(tokens, fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(largeTextPairs)("%s sobre %s chega a 3 (texto grande)", (fg, bg) => {
    expect(contrast(tokens, fg, bg)).toBeGreaterThanOrEqual(3);
  });
});
