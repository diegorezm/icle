import { Badge, Button, Field, Notice, Sheet, textLinkClass } from "@icle/ui";
import { useState } from "react";
import type { useTimerTokens } from "../hooks/useTimerTokens";

function formatTimestamp(ms: number | null): string {
  if (!ms) return "Nunca usado";
  return new Date(ms).toLocaleDateString("pt-BR");
}

export function TimerIntegrationCard({
  timerTokens,
}: {
  timerTokens: ReturnType<typeof useTimerTokens>;
}) {
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const copyText = async (text: string, kind: "token" | "config") => {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === "token") {
        setCopiedToken(true);
        setTimeout(() => setCopiedToken(false), 2000);
      } else {
        setCopiedConfig(true);
        setTimeout(() => setCopiedConfig(false), 2000);
      }
    } catch {
      // Clipboard indisponível; o usuário pode copiar manualmente.
    }
  };

  return (
    <Sheet title="Timer externo" tone="teal" ribbonSize="sm" className="pt-[26px]">
      <div className="flex flex-col gap-3">
        <p className="text-sm">
          Conecte o{" "}
          <a
            href="https://diegorezm.github.io/pomolotl/"
            target="_blank"
            rel="noreferrer"
            className={textLinkClass}
          >
            Pomolotl
          </a>{" "}
          ou outro timer compatível com webhook para enviar seus blocos concluídos direto para cá.
        </p>

        {timerTokens.error && <Notice tone="error">{timerTokens.error}</Notice>}

        {timerTokens.createdToken && (
          <div className="flex flex-col gap-2 rounded-control border-2 border-teal bg-paper-sunken p-3">
            <p className="text-sm font-bold text-ink">
              Copie seu token agora. Ele não será mostrado novamente.
            </p>
            <code className="break-all rounded bg-paper px-2 py-1.5 text-xs text-ink">
              {timerTokens.createdToken}
            </code>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="quiet"
                onClick={() => void copyText(timerTokens.createdToken!, "token")}
              >
                {copiedToken ? "Token copiado" : "Copiar token"}
              </Button>
              <Button
                variant="quiet"
                onClick={() => void copyText(timerTokens.configSnippet, "config")}
              >
                {copiedConfig ? "Trecho copiado" : "Copiar config.toml"}
              </Button>
              <Button variant="quiet" onClick={timerTokens.dismissCreatedToken}>
                Fechar
              </Button>
            </div>
            <pre className="overflow-x-auto rounded bg-paper p-2 text-xs text-ink-muted">
              {timerTokens.configSnippet}
            </pre>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void timerTokens.create();
          }}
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <Field
            className="min-w-0 flex-1"
            label="Nome do token"
            value={timerTokens.name}
            onChange={(e) => timerTokens.setName(e.target.value)}
            placeholder="Pomolotl"
          />
          <Button type="submit" disabled={timerTokens.pending}>
            Gerar token
          </Button>
        </form>

        {timerTokens.tokens.length > 0 && (
          <div className="flex flex-col gap-2 border-t-[1.5px] border-dashed border-rule pt-3">
            {timerTokens.tokens.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-control border-2 border-rule bg-paper-sunken px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-bold text-ink">{item.name}</span>
                    <Badge>{item.tokenPrefix}…</Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    Último uso: {formatTimestamp(item.lastUsedAt)}
                  </p>
                </div>
                <Button
                  variant="quiet"
                  disabled={timerTokens.pending}
                  onClick={() => void timerTokens.revoke(item.id)}
                >
                  Revogar
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}
