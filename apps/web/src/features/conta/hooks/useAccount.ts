import { authClient, authErrorMessage, signOut as endSession, useSession } from "@global/auth";
import { clearCachedSessionUser } from "@global/guards";
import { saveSessionToken } from "@global/http";
import { queryClient } from "@global/query";
import { syncLabel, useStoreActions, useSyncState } from "@global/store/useStore";
import { timerStore } from "@global/timer/timerStore";
import { type AppData } from "@icle/domain";
import { parseBackupJson } from "@icle/sync";
import { platform } from "@platform/index";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useSubmit } from "./useSubmit";

export function useAccount() {
  const navigate = useNavigate();
  const session = useSession();
  const sync = useSyncState();
  const { update } = useStoreActions();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [password, setPassword] = useState("");

  // Editar nome
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameNotice, setNameNotice] = useState("");

  // Trocar senha
  const [changingPassword, setChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");

  // Importar backup JSON
  const [pendingBackup, setPendingBackup] = useState<{ data: AppData; exams: number; sessions: number } | null>(null);
  const [backupNotice, setBackupNotice] = useState("");
  const [backupError, setBackupError] = useState("");

  const form = useSubmit();

  const signOut = () =>
    form.run(async () => {
      await endSession();
      await navigate({ to: "/entrar" });
    });

  const openEditName = () => {
    setNameDraft(session.data?.user.name ?? "");
    setNameNotice("");
    form.setError("");
    setEditingName(true);
  };

  const saveName = () =>
    form.run(async () => {
      const clean = nameDraft.trim();
      if (!clean) return form.setError("Informe um nome válido.");
      const { error } = await authClient.updateUser({ name: clean });
      if (error) return form.setError(authErrorMessage(error));
      setEditingName(false);
      setNameNotice("Nome atualizado.");
    });

  const savePassword = () =>
    form.run(async () => {
      if (!currentPassword || newPassword.length < 8) {
        return form.setError("Informe a senha atual e uma nova senha com pelo menos 8 caracteres.");
      }
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (error) return form.setError(authErrorMessage(error));
      setCurrentPassword("");
      setNewPassword("");
      setChangingPassword(false);
      setPasswordNotice("Senha alterada.");
    });

  const readBackupFile = async (file: File | null) => {
    setBackupError("");
    setBackupNotice("");
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(JSON.parse(text));
      setPendingBackup({
        data: parsed,
        exams: parsed.exams.length,
        sessions: parsed.sessions.length,
      });
    } catch (error) {
      setPendingBackup(null);
      setBackupError(error instanceof Error ? error.message : "Não foi possível ler o arquivo de backup.");
    }
  };

  const confirmImportBackup = () => {
    if (!pendingBackup) return;
    timerStore.set(null);
    update(() => pendingBackup.data);
    setPendingBackup(null);
    setBackupNotice("Backup importado. Seus dados estão sendo sincronizados.");
  };

  const deleteAccount = () =>
    form.run(async () => {
      const userId = session.data?.user.id;
      const { error } = await authClient.deleteUser(password ? { password } : {});
      if (error) return form.setError(authErrorMessage(error));
      timerStore.set(null);
      clearCachedSessionUser();
      await saveSessionToken(null);
      if (userId) await platform.clearSyncStorage(userId);
      queryClient.clear();
      await navigate({ to: "/entrar", search: { aviso: "conta-excluida" } });
    });

  return {
    user: session.data?.user,
    loading: session.isPending,
    syncStatus: syncLabel(sync),
    editingName,
    setEditingName,
    openEditName,
    nameDraft,
    setNameDraft,
    nameNotice,
    saveName,
    changingPassword,
    setChangingPassword,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    passwordNotice,
    savePassword,
    pendingBackup,
    cancelImportBackup: () => setPendingBackup(null),
    readBackupFile,
    confirmImportBackup,
    backupNotice,
    backupError,
    confirmingDelete,
    setConfirmingDelete,
    password,
    setPassword,
    signOut,
    deleteAccount,
    ...form,
  };
}
