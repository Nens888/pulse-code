import {
  DEFAULT_UI_SETTINGS,
  buildUiVars,
  normalizeFontId,
  normalizeHex,
  type UiSettings,
} from "./ui-settings";

/** Тема, которую Pulse AI описывает в ответе на просьбу «сделай тему». */
export type AiTheme = {
  name: string;
  background: string;
  accent: string;
  surfaceOpacity: number;
  glass: boolean;
  glassBlur: number;
  font: string;
};

const OPEN_MARKERS = ["[[theme", "```theme", "```pulse-theme"];

const COMPLETE_MARKERS = [
  /\[\[\s*theme\s*\]\]\s*(\{[\s\S]*?\})/gi,
  /\[\[\s*theme\b([\s\S]*?)\]\]/gi,
  /```(?:theme|pulse-theme)\s*([\s\S]*?)```/gi,
];

const FENCE = /```(?:json)?\s*([\s\S]*?)```/gi;

function clampNumber(value: unknown, min: number, max: number, fallback: number) {
  const number = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.round(Math.min(max, Math.max(min, number)));
}

function extractJson(raw: string): string | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");

  if (start < 0 || end <= start) {
    return null;
  }

  return raw.slice(start, end + 1);
}

function readColor(value: unknown): string | null {
  return typeof value === "string" ? normalizeHex(value) : null;
}

/** Превращает сырой объект от модели в проверенную тему. */
export function normalizeAiTheme(value: unknown): AiTheme | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const background = readColor(record.background);
  const accent = readColor(record.accent);

  if (!background || !accent) {
    return null;
  }

  const name =
    typeof record.name === "string" && record.name.trim()
      ? record.name.trim().slice(0, 40)
      : "Тема Pulse AI";

  return {
    name,
    background,
    accent,
    surfaceOpacity: clampNumber(record.surfaceOpacity, 40, 100, 78),
    glass: record.glass === true || record.glass === "true",
    glassBlur: clampNumber(record.glassBlur, 6, 24, 14),
    font: normalizeFontId(record.font),
  };
}

function themeFromJsonText(raw: string): AiTheme | null {
  const json = extractJson(raw);

  if (!json) {
    return null;
  }

  try {
    return normalizeAiTheme(JSON.parse(json));
  } catch {
    return null;
  }
}

/**
 * Ищет тему в ответе модели. Понимает маркер `[[THEME {...}]]` и блок
 * ` ```theme `, а также молча пропускает ответы без темы.
 */
export function parseAiTheme(content: string): AiTheme | null {
  for (const pattern of COMPLETE_MARKERS) {
    pattern.lastIndex = 0;

    const match = pattern.exec(content);

    if (!match) {
      continue;
    }

    const theme = themeFromJsonText(match[1]);

    if (theme) {
      return theme;
    }
  }

  // Страховка: модель иногда оборачивает блок в ```json, хотя это запрещено.
  FENCE.lastIndex = 0;

  for (const match of content.matchAll(FENCE)) {
    const theme = themeFromJsonText(match[1]);

    if (theme) {
      return theme;
    }
  }

  return null;
}

/**
 * Убирает служебный блок темы из текста ответа. Незакрытый маркер в конце
 * (пока ответ ещё стримится) тоже скрывается, чтобы не мигал сырой JSON.
 */
export function stripAiThemeBlocks(content: string) {
  let text = content;

  for (const pattern of COMPLETE_MARKERS) {
    pattern.lastIndex = 0;
    text = text.replace(pattern, "");
  }

  // ```json с описанием темы — тоже служебный блок, а не часть ответа.
  text = text.replace(FENCE, (whole, body: string) =>
    themeFromJsonText(body) ? "" : whole,
  );

  const lower = text.toLowerCase();
  let cut = text.length;

  for (const marker of OPEN_MARKERS) {
    const index = lower.indexOf(marker);

    if (index >= 0 && index < cut) {
      cut = index;
    }
  }

  return text.slice(0, cut).replace(/\s+$/, "");
}

/** Настройки оформления, которые получатся после применения темы. */
export function themeToSettings(theme: AiTheme): UiSettings {
  return {
    ...DEFAULT_UI_SETTINGS,
    background: "custom",
    backgroundCustom: theme.background,
    accent: "custom",
    accentCustom: theme.accent,
    surfaceOpacity: theme.surfaceOpacity,
    glass: theme.glass,
    glassBlur: theme.glassBlur,
    font: theme.font,
  };
}

/** CSS-переменные для локального предпросмотра — на страницу не влияют. */
export function themePreviewVars(theme: AiTheme) {
  return buildUiVars(themeToSettings(theme));
}
