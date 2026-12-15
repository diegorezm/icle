export type SafeLink = {
  href: string;
  label: string;
};

const URL_PATTERN = /https?:\/\/[^\s<>()]+/gi;

/**
 * Extrai links http/https seguros de um texto livre (roteiro ou material).
 * Nunca aceita outros protocolos (javascript:, data:, etc.).
 */
export function extractSafeLinks(text?: string): SafeLink[] {
  if (!text) return [];
  const seen = new Set<string>();
  const links: SafeLink[] = [];
  for (const raw of text.match(URL_PATTERN) ?? []) {
    const cleaned = raw.replace(/[.,;!?)\]]+$/, "");
    let parsed: URL;
    try {
      parsed = new URL(cleaned);
    } catch {
      continue;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
    const href = parsed.toString();
    if (seen.has(href)) continue;
    seen.add(href);
    const host = parsed.hostname.replace(/^www\./, "");
    const path = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname.replace(/\/$/, "") : "";
    const shortPath = path.length > 26 ? `${path.slice(0, 23)}…` : path;
    links.push({ href, label: `${host}${shortPath}` });
  }
  return links;
}
