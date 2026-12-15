import type { Platform } from "./types";
import { webPush } from "./webPush";

const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/** Na web, app e API são a mesma origem: caminho relativo e cookie de sessão. */
const blockEndApi = (init: RequestInit) =>
  fetch("/api/push/fim-de-bloco", { credentials: "same-origin", ...init }).then(
    () => undefined,
    () => undefined,
  );

export const webPlatform: Platform = {
  native: false,
  externalTimerLinks: true,
  openExternalProtocol(url: string) {
    if (typeof document === "undefined") return;
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.setAttribute("aria-hidden", "true");
    iframe.src = url;
    document.body.appendChild(iframe);
    window.setTimeout(() => iframe.remove(), 2000);
  },
  syncStorage: async (userId) => (await import("./browserSync")).browserSyncStorage(userId),
  clearSyncStorage: async (userId) => (await import("./browserSync")).clearBrowserSyncStorage(userId),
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
        // Armazenamento indisponível ou cheio (ex.: aba privada).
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
      return storage()?.getItem(key) ?? null;
    },
    async set(key, value) {
      storage()?.setItem(key, value);
    },
    async remove(key) {
      storage()?.removeItem(key);
    },
  },
  notifications: {
    async requestPermission() {
      if (!("Notification" in window)) return false;
      return (await Notification.requestPermission()) === "granted";
    },
    async show(title, body) {
      if ("Notification" in window && Notification.permission === "granted")
        new Notification(title, { body });
    },
  },
  // Com a aba fechada, quem avisa é o servidor (Web Push); sem avisos ligados, é ignorado.
  blockEnd: {
    schedule: (endsAt, subject) =>
      blockEndApi({
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ endsAt, subject }),
      }),
    cancel: () => blockEndApi({ method: "DELETE" }),
  },
  // Na web, o tempo aparece no título da aba (TimerTicker).
  studyTimer: {
    showRunning: async () => undefined,
    showPaused: async () => undefined,
    clear: async () => undefined,
    onPause: () => () => undefined,
  },
  reviewReminders: { set: async () => undefined },
  push: { ...webPush, serverManaged: true },
  vibrate(pattern) {
    navigator.vibrate?.(pattern);
  },
};
