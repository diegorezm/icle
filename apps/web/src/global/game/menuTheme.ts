import { applyThemeToDocument, isMenuThemeId, MENU_THEMES, type MenuThemeId } from "@icle/ui";
import { platform } from "@platform/index";
import { useSyncExternalStore } from "react";

export { MENU_THEMES };

const KEY = "tema_menu";
const DEFAULT: MenuThemeId = "bosque";

function read(): MenuThemeId {
  try {
    const raw = platform.preferences.get(KEY);
    return isMenuThemeId(raw) ? raw : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

let current: MenuThemeId = read();
const listeners = new Set<() => void>();

export function initMenuTheme(): void {
  current = read();
  applyThemeToDocument(current);
}

export const menuThemeStore = {
  get: () => current,
  set(next: MenuThemeId) {
    if (next === current) return;
    current = next;
    applyThemeToDocument(next);
    platform.preferences.set(KEY, next);
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useMenuTheme(): MenuThemeId {
  return useSyncExternalStore(menuThemeStore.subscribe, menuThemeStore.get, () => DEFAULT);
}
