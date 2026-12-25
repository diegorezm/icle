import { App } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { SplashScreen } from "@capacitor/splash-screen";

type Navigate = (path: string) => void;

/**
 * Comportamento de app no Android e no iOS: botão voltar, links que abrem o
 * app (icle:// e links universais), toque em notificação e a tela de
 * abertura. Só roda no app nativo.
 */
function safeInternalPath(rawPath: string, search = ""): string | null {
  const cleaned = `/${rawPath.replace(/^\/+/, "").replace(/\/+$/, "")}`;
  if (!cleaned.startsWith("/") || cleaned.startsWith("//") || cleaned.includes("\\")) return null;
  return `${cleaned}${search}`;
}

export function setupNativeShell(navigate: Navigate) {
  void App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else void App.minimizeApp();
  });

  void App.addListener("appUrlOpen", ({ url }) => {
    try {
      const parsed = new URL(url);
      // icle://estudar → /estudar; https://.../revisoes → /revisoes
      if (parsed.protocol === "icle:") {
        const target = safeInternalPath(`${parsed.host}${parsed.pathname}`, parsed.search);
        if (target) navigate(target);
        return;
      }
      if (parsed.protocol === "https:" && parsed.origin === window.location.origin) {
        const target = safeInternalPath(parsed.pathname, parsed.search);
        if (target) navigate(target);
      }
    } catch {
      // Link que não é do app: ignora.
    }
  });

  void LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
    const raw = (notification.extra as { url?: unknown } | undefined)?.url;
    if (typeof raw !== "string") return;
    try {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.origin !== window.location.origin) return;
      const target = safeInternalPath(parsed.pathname, parsed.search);
      if (target) navigate(target);
    } catch {
      // Ignora payload malformado.
    }
  });

  void SplashScreen.hide();
}
