"use client";

import { useCallback, useSyncExternalStore } from "react";
import { MoonIcon, PumpkinIcon } from "./icons";

type Theme = "halloween" | "classic";

const STORAGE_KEY = "pulse-theme";
const CHANGE_EVENT = "pulse-theme-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readTheme(defaultTheme: Theme): Theme {
  const value = document.documentElement.dataset.theme;

  if (value === "classic" || value === "midnight") {
    return "classic";
  }

  if (value === "halloween") {
    return "halloween";
  }

  return defaultTheme;
}

/**
 * Тема берётся из атрибута на <html>. Если пользователь ещё ничего не выбрал,
 * страницы входа и регистрации показывают классику, остальное — Хэллоуин.
 */
export function useTheme(defaultTheme: Theme = "halloween") {
  const getSnapshot = useCallback(
    () => readTheme(defaultTheme),
    [defaultTheme],
  );
  const getServerSnapshot = useCallback(() => defaultTheme, [defaultTheme]);
  const theme = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  function setTheme(next: Theme) {
    document.documentElement.dataset.theme = next;

    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode can forbid storage; the theme still applies for the tab.
    }

    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return { theme, setTheme };
}

export function ThemeToggle({
  defaultTheme = "halloween",
}: {
  defaultTheme?: Theme;
} = {}) {
  const { theme, setTheme } = useTheme(defaultTheme);
  const next: Theme = theme === "halloween" ? "classic" : "halloween";
  const label =
    next === "classic" ? "Включить классическую тему" : "Включить Хэллоуин";

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      title={label}
      aria-label={label}
      className="grid h-10 w-10 place-items-center rounded-full border border-line/70 bg-card/70 text-soft transition-colors hover:border-accent/40 hover:text-accent"
    >
      {theme === "halloween" ? <MoonIcon size={19} /> : <PumpkinIcon size={20} />}
    </button>
  );
}

/** Сбрасывает тему к заводской: Хэллоуин без сохранённого выбора. */
export function resetTheme() {
  document.documentElement.dataset.theme = "halloween";

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function ThemePicker() {
  const { theme, setTheme } = useTheme();

  const options: { value: Theme; label: string; hint: string }[] = [
    {
      value: "halloween",
      label: "Хэллоуин",
      hint: "Тыквы, призраки и тёплый янтарный свет",
    },
    {
      value: "classic",
      label: "Классика",
      hint: "Привычная нейтральная тёмная тема Pulse",
    },
  ];

  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {options.map((option) => {
        const active = theme === option.value;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={active}
            className={`rounded-2xl border p-3.5 text-left transition-colors ${
              active
                ? "border-accent/55 bg-accent/10"
                : "border-line/70 bg-white/[0.02] hover:border-accent/30"
            }`}
          >
            <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
              {option.value === "halloween" ? (
                <PumpkinIcon size={18} className="text-accent" />
              ) : (
                <MoonIcon size={18} className="text-soft" />
              )}
              {option.label}
            </span>
            <span className="mt-1 block text-[12px] leading-5 text-muted">
              {option.hint}
            </span>
          </button>
        );
      })}
    </div>
  );
}
