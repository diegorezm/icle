import { Button, Field, Notice, Sheet } from "@icle/ui";
import type { useAccount } from "../hooks/useAccount";
import type { useNotifications } from "../hooks/useNotifications";
import type { usePrivacy } from "../hooks/usePrivacy";
import type { useTimerTokens } from "../hooks/useTimerTokens";
import { FormShell } from "./FormShell";
import { PrivacySheet } from "./PrivacySheet";
import { TimerIntegrationCard } from "./TimerIntegrationCard";

/** Conta: dados, nome, senha, avisos, timer externo, privacidade e exclusão (LGPD e lojas). */
export function AccountView({
  form,
  notifications,
  privacy,
  timerTokens,
}: {
  form: ReturnType<typeof useAccount>;
  notifications: ReturnType<typeof useNotifications>;
  privacy: ReturnType<typeof usePrivacy>;
  timerTokens: ReturnType<typeof useTimerTokens>;
}) {
  if (!form.user) return null;
  return (
    <div className="mx-auto flex max-w-md flex-col gap-[26px]">
      <Sheet title="Sua conta" headingLevel="h1">
        <div className="flex flex-col gap-3">
          {form.error && <Notice tone="error">{form.error}</Notice>}
          {form.nameNotice && <Notice>{form.nameNotice}</Notice>}
          {form.passwordNotice && <Notice>{form.passwordNotice}</Notice>}

          <div>
            <p>
              <strong>{form.user.name}</strong>
            </p>
            <p className="text-sm text-ink-muted">
              {form.user.email} · {form.syncStatus}
            </p>
          </div>

          {form.editingName ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void form.saveName();
              }}
              className="flex flex-col gap-2 rounded-control border-2 border-rule bg-paper-sunken p-3"
              noValidate
            >
              <Field
                label="Novo nome"
                autoComplete="name"
                value={form.nameDraft}
                onChange={(e) => form.setNameDraft(e.target.value)}
                autoFocus
              />
              <div className="flex gap-2">
                <Button variant="quiet" className="flex-1" onClick={() => form.setEditingName(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1" disabled={form.pending}>
                  Salvar
                </Button>
              </div>
            </form>
          ) : null}

          {form.changingPassword ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void form.savePassword();
              }}
              className="flex flex-col gap-2 rounded-control border-2 border-rule bg-paper-sunken p-3"
              noValidate
            >
              <Field
                label="Senha atual"
                type="password"
                autoComplete="current-password"
                value={form.currentPassword}
                onChange={(e) => form.setCurrentPassword(e.target.value)}
              />
              <Field
                label="Nova senha"
                type="password"
                autoComplete="new-password"
                hint="Pelo menos 8 caracteres."
                value={form.newPassword}
                onChange={(e) => form.setNewPassword(e.target.value)}
              />
              <div className="flex gap-2">
                <Button variant="quiet" className="flex-1" onClick={() => form.setChangingPassword(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1" disabled={form.pending}>
                  Alterar senha
                </Button>
              </div>
            </form>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {!form.editingName && (
              <Button variant="quiet" disabled={form.pending} onClick={form.openEditName}>
                Editar nome
              </Button>
            )}
            {!form.changingPassword && (
              <Button
                variant="quiet"
                disabled={form.pending}
                onClick={() => {
                  form.setError("");
                  form.setChangingPassword(true);
                }}
              >
                Trocar senha
              </Button>
            )}
            <Button variant="gold" disabled={form.pending} onClick={form.signOut}>
              Sair
            </Button>
          </div>

          <FormShell onSubmit={form.deleteAccount} error="">
            {form.confirmingDelete ? (
              <>
                <p className="font-bold">
                  Excluir a conta apaga todos os seus dados, sem volta. Confirme com sua senha.
                </p>
                <Field
                  label="Senha"
                  type="password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => form.setPassword(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    variant="quiet"
                    className="flex-1"
                    onClick={() => form.setConfirmingDelete(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" className="flex-1" disabled={form.pending}>
                    Excluir
                  </Button>
                </div>
              </>
            ) : (
              <Button variant="quiet" className="text-rose-strong" onClick={() => form.setConfirmingDelete(true)}>
                Excluir conta
              </Button>
            )}
          </FormShell>
        </div>
      </Sheet>
      {notifications.available && (
        <Sheet title="Avisos" tone="gold" ribbonSize="sm" className="pt-[26px]">
          <p className="mb-3 text-sm">
            Um aviso quando o tempo do bloco acabar e um lembrete por dia se houver revisão vencida. Nada além disso.
          </p>
          {notifications.error && (
            <div className="mb-3">
              <Notice tone="error">{notifications.error}</Notice>
            </div>
          )}
          {notifications.enabled ? (
            <Button variant="quiet" disabled={notifications.pending} onClick={() => void notifications.turnOff()}>
              Desligar avisos
            </Button>
          ) : (
            <Button disabled={notifications.pending || notifications.enabled === null} onClick={() => void notifications.turnOn()}>
              Ligar avisos
            </Button>
          )}
        </Sheet>
      )}
      <TimerIntegrationCard timerTokens={timerTokens} />
      <PrivacySheet privacy={privacy} />
      <p className="text-center text-sm text-ink-muted">
        O código do Icle é aberto (FSL-1.1).{" "}
        <a href="https://github.com/diegorezm/icle" className="font-bold text-teal-strong underline">
          Ver o código
        </a>
      </p>
    </div>
  );
}
