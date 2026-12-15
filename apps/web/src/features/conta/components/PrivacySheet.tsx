import { BottomSheet, Button, Notice, Sheet, textLinkClass } from "@icle/ui";
import { downloadExport } from "@global/exportDownload";
import { LEGAL_PATHS, LEGAL_TITLES, type LegalDocument } from "@global/legal/legal";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { useAccount } from "../hooks/useAccount";
import type { usePrivacy } from "../hooks/usePrivacy";

const formatDate = (version: string) => version.split("-").reverse().join("/");

/** Privacidade: exportar/importar os dados, cookies e as versões aceitas. */
export function PrivacySheet({
  privacy,
  account,
}: {
  privacy: ReturnType<typeof usePrivacy>;
  account: ReturnType<typeof useAccount>;
}) {
  const [exporting, setExporting] = useState<"json" | "csv" | null>(null);
  const [exportError, setExportError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const runExport = async (format: "json" | "csv") => {
    setExporting(format);
    setExportError("");
    try {
      await downloadExport(format);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "Não deu para baixar seus dados.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <Sheet title="Privacidade e backup" tone="gold" ribbonSize="sm" className="pt-[26px]">
      <p className="mb-3 text-sm">Leve seu estudo para onde quiser: baixe em JSON/CSV ou restaure um backup JSON.</p>
      {exportError && (
        <div className="mb-3">
          <Notice tone="error">{exportError}</Notice>
        </div>
      )}
      {account.backupError && (
        <div className="mb-3">
          <Notice tone="error">{account.backupError}</Notice>
        </div>
      )}
      {account.backupNotice && (
        <div className="mb-3">
          <Notice>{account.backupNotice}</Notice>
        </div>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="quiet" disabled={exporting !== null} onClick={() => void runExport("json")}>
          Baixar tudo (JSON)
        </Button>
        <Button variant="quiet" disabled={exporting !== null} onClick={() => void runExport("csv")}>
          Baixar sessões (CSV)
        </Button>
        <Button variant="quiet" onClick={() => fileRef.current?.click()}>
          Importar backup (JSON)
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Escolher arquivo de backup JSON"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            e.target.value = "";
            void account.readBackupFile(file);
          }}
        />
      </div>
      <Button variant="quiet" onClick={privacy.openCookies}>
        Preferências de cookies
      </Button>
      <ul className="mt-4 grid gap-1 text-sm">
        {(Object.keys(LEGAL_TITLES) as LegalDocument[]).map((document) => {
          const accepted = privacy.latest(document);
          return (
            <li key={document}>
              <Link to={LEGAL_PATHS[document]} className={textLinkClass}>
                {LEGAL_TITLES[document]}
              </Link>
              {accepted && (
                <span className="text-ink-muted"> · versão de {formatDate(accepted.version)} aceita</span>
              )}
            </li>
          );
        })}
      </ul>
      <BottomSheet
        open={Boolean(account.pendingBackup)}
        onOpenChange={(open) => !open && account.cancelImportBackup()}
        title="Importar backup?"
        description={
          account.pendingBackup
            ? `O arquivo traz ${account.pendingBackup.exams} ${account.pendingBackup.exams === 1 ? "campanha" : "campanhas"} e ${account.pendingBackup.sessions} ${account.pendingBackup.sessions === 1 ? "sessão" : "sessões"}. Isso substitui seus dados atuais.`
            : undefined
        }
      >
        <div className="flex gap-2">
          <Button variant="quiet" className="flex-1" onClick={account.cancelImportBackup}>
            Cancelar
          </Button>
          <Button className="flex-1" onClick={account.confirmImportBackup}>
            Substituir dados
          </Button>
        </div>
      </BottomSheet>
    </Sheet>
  );
}
