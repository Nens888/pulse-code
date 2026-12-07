"use client";

import { type CSSProperties } from "react";
import { themePreviewVars, type AiTheme } from "@/lib/ai-theme";
import { UI_FONTS } from "@/lib/ui-settings";
import { updateUiSettings, useUiProfile } from "./ui-settings-store";
import { CheckIcon, SparkleIcon } from "./icons";

/**
 * Предпросмотр темы, которую предложил Pulse AI, и кнопка применения.
 * Все CSS-переменные заданы локально на карточке, поэтому страница
 * перекрашивается только после нажатия кнопки.
 */
export function AiThemeCard({ theme }: { theme: AiTheme }) {
  const profile = useUiProfile();
  const fontLabel =
    UI_FONTS.find((font) => font.id === theme.font)?.label ?? "Как сейчас";
  const applied =
    profile.settings.background === "custom" &&
    profile.settings.backgroundCustom === theme.background &&
    profile.settings.accent === "custom" &&
    profile.settings.accentCustom === theme.accent &&
    profile.settings.surfaceOpacity === theme.surfaceOpacity &&
    profile.settings.glass === theme.glass &&
    profile.settings.glassBlur === theme.glassBlur &&
    profile.settings.font === theme.font;

  const vars = themePreviewVars(theme);
  const previewStyle = {
    ...vars,
    fontFamily: vars["--ui-font"],
    backgroundColor: "var(--color-page)",
    backgroundImage:
      "radial-gradient(220px 130px at 8% -10%, var(--ui-glow-1), transparent 68%), radial-gradient(240px 150px at 96% -6%, var(--ui-glow-2), transparent 70%)",
  } as CSSProperties;

  function apply() {
    updateUiSettings({
      background: "custom",
      backgroundCustom: theme.background,
      accent: "custom",
      accentCustom: theme.accent,
      surfaceOpacity: theme.surfaceOpacity,
      glass: theme.glass,
      glassBlur: theme.glassBlur,
      font: theme.font,
    });
  }

  return (
    <div className="mt-2 w-full overflow-hidden rounded-2xl border border-line/70 bg-[var(--color-field)]/50">
      <div className="flex items-center gap-2 border-b border-line/60 px-3 py-2">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
          <SparkleIcon size={13} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-faint">
            Тема от Pulse AI
          </p>
          <p className="truncate text-[12.5px] font-semibold text-ink">
            {theme.name}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span
            title={`Фон ${theme.background}`}
            style={{ backgroundColor: theme.background }}
            className="h-5 w-5 rounded-full border border-white/25 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)]"
          />
          <span
            title={`Акцент ${theme.accent}`}
            style={{ backgroundColor: theme.accent }}
            className="h-5 w-5 rounded-full border border-white/25 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)]"
          />
        </div>
      </div>

      <div style={previewStyle} className="relative p-2.5">
        <div className="relative flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <span
              className="h-5 w-5 rounded-full"
              style={{
                background:
                  "linear-gradient(135deg, var(--color-accent), var(--color-accent-soft))",
              }}
            />
            <span className="h-1.5 w-16 rounded-full bg-[var(--color-muted)]/70" />
            <span className="ml-auto h-4 w-10 rounded-full bg-[var(--color-accent)]/25" />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="h-7 w-7 shrink-0 rounded-full bg-[var(--color-elevated)]" />
            <div
              className="max-w-[76%] rounded-xl rounded-bl-md px-2.5 py-1.5"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-card) calc(var(--ui-surface-alpha) * 100%), transparent)",
                border: "1px solid var(--color-line)",
              }}
            >
              <span className="block h-1.5 w-24 rounded-full bg-[var(--color-soft)]/80" />
              <span
                className="mt-1 block text-[10px] leading-[1.45]"
                style={{ color: "var(--color-muted)" }}
              >
                Привет! Как тебе тема?
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5">
            <div
              className="max-w-[76%] rounded-xl rounded-br-md px-2.5 py-1.5"
              style={{ backgroundColor: "var(--color-accent)" }}
            >
              <span className="block h-1.5 w-20 rounded-full bg-[var(--color-accent-ink)]/70" />
            </div>
            <span
              className="h-7 w-7 shrink-0 rounded-full"
              style={{ backgroundColor: "var(--color-elevated)" }}
            />
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-field)]/80 px-2.5 py-1.5">
            <span className="h-1.5 flex-1 rounded-full bg-[var(--color-faint)]/60" />
            <span className="h-4 w-4 rounded-full bg-[var(--color-accent)]" />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-line/60 px-3 py-2 text-[10px] text-faint">
        <span className="rounded-full bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] text-soft">
          {theme.background}
        </span>
        <span className="rounded-full bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] text-soft">
          {theme.accent}
        </span>
        <span className="rounded-full bg-white/[0.05] px-1.5 py-0.5">
          {theme.glass ? "стекло" : "матовый фон"}
        </span>
        <span className="rounded-full bg-white/[0.05] px-1.5 py-0.5">
          прозрачность {theme.surfaceOpacity}%
        </span>
        <span className="rounded-full bg-white/[0.05] px-1.5 py-0.5">
          шрифт: {fontLabel}
        </span>
      </div>

      <div className="px-2.5 pb-2.5">
        <button
          type="button"
          onClick={apply}
          disabled={applied}
          className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-semibold transition-colors ${
            applied
              ? "border border-accent/40 bg-accent/10 text-accent"
              : "bg-accent text-[var(--color-accent-ink)] hover:bg-accent-soft"
          }`}
        >
          {applied ? (
            <>
              <CheckIcon size={14} />
              Тема применена
            </>
          ) : (
            <>
              <SparkleIcon size={14} />
              Применить тему
            </>
          )}
        </button>
      </div>
    </div>
  );
}
