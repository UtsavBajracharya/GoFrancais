export type ThemePreference = "light" | "dark" | "system";

const THEME_KEY = "gf_theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Inlined in <head> so the saved theme is applied before the first paint.
 * Must resolve the theme the same way as getResolvedTheme().
 */
export const THEME_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("${DARK_QUERY}").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

const listeners = new Set<() => void>();

export function getThemePreference(): ThemePreference {
  const stored = window.localStorage.getItem(THEME_KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
}

export function getResolvedTheme(): "light" | "dark" {
  const pref = getThemePreference();
  if (pref !== "system") return pref;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

export function setThemePreference(pref: ThemePreference) {
  if (pref === "system") window.localStorage.removeItem(THEME_KEY);
  else window.localStorage.setItem(THEME_KEY, pref);
  listeners.forEach((l) => l());
}

/** Subscribe to theme changes from this tab, other tabs and the operating system (for useSyncExternalStore). */
export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    // key is null when storage is cleared
    if (e.key === THEME_KEY || e.key === null) listener();
  };
  const media = window.matchMedia(DARK_QUERY);
  window.addEventListener("storage", onStorage);
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", listener);
  };
}
