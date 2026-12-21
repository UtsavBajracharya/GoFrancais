"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { getResolvedTheme, getThemePreference, setThemePreference, subscribeTheme, type ThemePreference } from "@/lib/theme";
import { cn } from "./ui";

/** Keeps <html data-theme> up to date after the inline script has set it for the first paint. */
export function ThemeSync() {
  useLayoutEffect(() => {
    const apply = () => {
      document.documentElement.dataset.theme = getResolvedTheme();
    };
    // Also needed on mount: in development, Strict Mode clears the attribute set by the script.
    apply();
    return subscribeTheme(apply);
  }, []);
  return null;
}

/** Icon button that switches between light and dark. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, getResolvedTheme, () => "light");
  return (
    <button
      type="button"
      onClick={() => setThemePreference(theme === "dark" ? "light" : "dark")}
      className={cn("rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800", className)}
      aria-pressed={theme === "dark"}
      aria-label="Dark mode"
      title="Toggle dark mode"
    >
      {/* Switched in CSS so the right icon shows before hydration. */}
      <Moon className="size-[18px] dark:hidden" />
      <Sun className="hidden size-[18px] dark:block" />
    </button>
  );
}

const OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Light / Dark / System choice. Applies immediately and is remembered in this browser. */
export function ThemePicker() {
  const preference = useSyncExternalStore<ThemePreference>(subscribeTheme, getThemePreference, () => "system");
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2">
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <label
          key={value}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ring-1 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-500",
            preference === value ? "bg-brand-50 text-brand-700 ring-brand-300" : "bg-surface text-slate-600 ring-slate-200 hover:bg-slate-50",
          )}
        >
          <input
            type="radio"
            name="theme"
            value={value}
            checked={preference === value}
            onChange={() => setThemePreference(value)}
            className="sr-only"
          />
          <Icon className="size-4" />
          {label}
        </label>
      ))}
    </div>
  );
}
