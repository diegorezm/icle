import { SecureStorage } from "@aparajita/capacitor-secure-storage";
import { Capacitor, type PluginListenerHandle, registerPlugin } from "@capacitor/core";
import { Haptics } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { Platform } from "./types";

const isAndroid = () => Capacitor.getPlatform() === "android";

/** Plugin próprio do Android: serviço em primeiro plano com o tempo correndo. */
type StudyTimerPlugin = {
  showRunning(options: { since: number; accumulatedMs: number; subject: string }): Promise<void>;
  showPaused(options: { accumulatedMs: number; subject: string }): Promise<void>;
  clear(): Promise<void>;
  addListener(event: "pause", listener: () => void): Promise<PluginListenerHandle>;
};
const StudyTimer = registerPlugin<StudyTimerPlugin>("StudyTimer");

const BLOCK_END_ID = 1;
/** Ids 1000 a 1013: um lembrete de revisão por dia, nos próximos 14 dias. */
const REVIEW_IDS = Array.from({ length: 14 }, (_, i) => 1000 + i);
const AVISOS = "avisos";

const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const granted = async () => (await LocalNotifications.checkPermissions()).display === "granted";

export const nativePlatform: Platform = {
  native: true,
  externalTimerLinks: false,
  openExternalProtocol() {},
  syncStorage: async (userId) => (await import("./nativeSync")).nativeSyncStorage(userId),
  clearSyncStorage: async (userId) => (await import("./nativeSync")).clearNativeSyncStorage(userId),
  preferences: {
    get: (key) => {
      try {
        return storage()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set: (key, value) => {
      try {
        storage()?.setItem(key, value);
      } catch {
        // Armazenamento indisponível ou cheio.
      }
    },
    remove: (key) => {
      try {
        storage()?.removeItem(key);
      } catch {
        // Ignora falha ao limpar.
      }
    },
  },
  secureStorage: {
    async get(key) {
      const value = await SecureStorage.get(key);
      return typeof value === "string" ? value : null;
    },
    async set(key, value) {
      await SecureStorage.set(key, value);
    },
    async remove(key) {
      await SecureStorage.remove(key);
    },
  },
  notifications: {
    async requestPermission() {
      return (await LocalNotifications.requestPermissions()).display === "granted";
    },
    async show(title, body) {
      if (!(await granted())) return;
      await LocalNotifications.schedule({ notifications: [{ id: Date.now() % 100_000 + 100, title, body }] });
    },
  },
  // Notificação local agendada: funciona com o app fechado, sem servidor.
  blockEnd: {
    async schedule(endsAt, subject) {
      if (storage()?.getItem(AVISOS) !== "1" || !(await granted())) return;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: BLOCK_END_ID,
            title: "Bloco concluído",
            body: `O tempo de ${subject} acabou. Registre o estudo quando quiser.`,
            schedule: { at: new Date(endsAt), allowWhileIdle: true },
            extra: { url: "/estudar" },
          },
        ],
      });
    },
    async cancel() {
      await LocalNotifications.cancel({ notifications: [{ id: BLOCK_END_ID }] });
    },
  },
  studyTimer: {
    showRunning: (since, accumulatedMs, subject) =>
      isAndroid() ? StudyTimer.showRunning({ since, accumulatedMs, subject }) : Promise.resolve(),
    showPaused: (accumulatedMs, subject) =>
      isAndroid() ? StudyTimer.showPaused({ accumulatedMs, subject }) : Promise.resolve(),
    clear: () => (isAndroid() ? StudyTimer.clear() : Promise.resolve()),
    onPause(listener) {
      if (!isAndroid()) return () => undefined;
      const handle = StudyTimer.addListener("pause", listener);
      return () => void handle.then((h) => h.remove());
    },
  },
  reviewReminders: {
    async set(days) {
      await LocalNotifications.cancel({ notifications: REVIEW_IDS.map((id) => ({ id })) });
      if (storage()?.getItem(AVISOS) !== "1" || !(await granted())) return;
      const notifications = days.slice(0, REVIEW_IDS.length).flatMap((day, i) => {
        const at = new Date(`${day.date}T08:00:00`);
        if (at.getTime() <= Date.now()) return [];
        return [
          {
            id: REVIEW_IDS[i],
            title: day.count === 1 ? "1 revisão para hoje" : `${day.count} revisões para hoje`,
            body: "Uma revisão rápida segura o que você já estudou.",
            schedule: { at, allowWhileIdle: true },
            extra: { url: "/revisoes" },
          },
        ];
      });
      if (notifications.length) await LocalNotifications.schedule({ notifications });
    },
  },
  vibrate(pattern) {
    const duration = Array.isArray(pattern) ? pattern.reduce((a, b) => a + b, 0) : pattern;
    void Haptics.vibrate({ duration: Math.min(duration, 1000) });
  },
  // No app, os avisos são notificações locais: ligar é só dar permissão.
  push: {
    serverManaged: false,
    supported: () => true,
    async current() {
      return storage()?.getItem(AVISOS) === "1" && (await granted()) ? "local" : null;
    },
    async subscribe() {
      const ok = (await LocalNotifications.requestPermissions()).display === "granted";
      if (ok) storage()?.setItem(AVISOS, "1");
      return null;
    },
    async unsubscribe() {
      storage()?.removeItem(AVISOS);
      await LocalNotifications.cancel({
        notifications: [{ id: BLOCK_END_ID }, ...REVIEW_IDS.map((id) => ({ id }))],
      }).catch(() => undefined);
      return null;
    },
  },
};
