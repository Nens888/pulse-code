/**
 * Пользовательская настройка интерфейса: фон, акцент, прозрачность плашек,
 * жидкое стекло и раскладка правой колонки. Всё хранится в localStorage.
 */

export type UiSettings = {
  background: string;
  backgroundCustom: string;
  accent: string;
  accentCustom: string;
  surfaceOpacity: number;
  glass: boolean;
  glassBlur: number;
  font: string;
  backgroundImage: string;
  backgroundDim: number;
  backgroundBlur: number;
  chatBackgroundImage: string;
  chatBackgroundDim: number;
  chatBackgroundBlur: number;
  locked: boolean;
  railOrder: string[];
  railScale: Record<string, number>;
};

export type UiProfile = {
  v: 1;
  settings: UiSettings;
  vars: Record<string, string>;
};

export type UiSlot = { profile: UiProfile; savedAt: string } | null;

export const DEFAULT_UI_SETTINGS: UiSettings = {
  background: "theme",
  backgroundCustom: "#0b0a10",
  accent: "theme",
  accentCustom: "#ff9a3f",
  surfaceOpacity: 80,
  glass: false,
  glassBlur: 14,
  font: "theme",
  backgroundImage: "",
  backgroundDim: 55,
  backgroundBlur: 0,
  chatBackgroundImage: "",
  chatBackgroundDim: 58,
  chatBackgroundBlur: 0,
  locked: true,
  railOrder: ["trends", "people"],
  railScale: { trends: 1, people: 1 },
};

/**
 * Шрифты интерфейса. Стеки только из локальных семейств: ничего не нужно
 * догружать, поэтому выбор работает и на медленной сети, и офлайн.
 */
export const UI_FONTS = [
  {
    id: "theme",
    label: "Как сейчас",
    hint: "Inter",
    stack: "",
  },
  {
    id: "system",
    label: "Системный",
    hint: "System UI",
    stack: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  {
    id: "humanist",
    label: "Гуманист",
    hint: "Trebuchet MS",
    stack: "'Trebuchet MS', 'Segoe UI', Tahoma, sans-serif",
  },
  {
    id: "serif",
    label: "С засечками",
    hint: "Georgia",
    stack: "Georgia, 'Times New Roman', 'Noto Serif', serif",
  },
  {
    id: "mono",
    label: "Моноширинный",
    hint: "Consolas",
    stack:
      "ui-monospace, 'Cascadia Mono', Consolas, 'Liberation Mono', monospace",
  },
  {
    id: "wide",
    label: "Широкий",
    hint: "Verdana",
    stack: "Verdana, Geneva, Tahoma, sans-serif",
  },
] as const;

export type UiFontId = (typeof UI_FONTS)[number]["id"];

export function normalizeFontId(value: unknown): UiFontId {
  return UI_FONTS.some((font) => font.id === value)
    ? (value as UiFontId)
    : "theme";
}

/**
 * Картинка фона хранится как data URL. Пускаем только изображения, чтобы
 * значение из localStorage нельзя было подставить в CSS как что-то другое.
 */
export function isImageDataUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^data:image\/(?:png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)
  );
}

export const UI_BACKGROUNDS = [
  {
    id: "theme",
    label: "Как в теме",
    color: "",
    preview: "linear-gradient(135deg, rgba(255,154,63,0.55), #0a0705)",
  },
  {
    id: "midnight",
    label: "Полночь",
    color: "#070b14",
    preview: "linear-gradient(135deg, #1b2740, #070b14)",
  },
  {
    id: "graphite",
    label: "Графит",
    color: "#0f1012",
    preview: "linear-gradient(135deg, #2a2c31, #0f1012)",
  },
  {
    id: "ember",
    label: "Уголь",
    color: "#140d07",
    preview: "linear-gradient(135deg, #4a2a10, #140d07)",
  },
  {
    id: "pine",
    label: "Хвоя",
    color: "#08120e",
    preview: "linear-gradient(135deg, #173d2c, #08120e)",
  },
  {
    id: "ocean",
    label: "Океан",
    color: "#06121a",
    preview: "linear-gradient(135deg, #123c52, #06121a)",
  },
] as const;

export const UI_ACCENTS = [
  { id: "theme", label: "Как в теме", color: "" },
  { id: "amber", label: "Янтарь", color: "#ff9a3f" },
  { id: "mint", label: "Мята", color: "#6fdcae" },
  { id: "ice", label: "Лёд", color: "#8cc8ff" },
  { id: "rose", label: "Роза", color: "#ff7d9c" },
  { id: "gold", label: "Золото", color: "#f0c96b" },
] as const;

/** Тёмные тона для подложки: от почти чёрного до глубокого синего. */
export const UI_CUSTOM_BACKGROUNDS = [
  "#070b14",
  "#0b0a10",
  "#0f1012",
  "#101418",
  "#0d1117",
  "#08120e",
  "#0a1418",
  "#140d07",
  "#160a12",
  "#1a1220",
  "#141018",
  "#1b1b1e",
  "#20242c",
  "#1f2a33",
  "#2a2118",
  "#231a2e",
  "#301d24",
  "#0c1a2c",
] as const;

/** Яркие тона для акцента: кнопки, ссылки, значки. */
export const UI_CUSTOM_ACCENTS = [
  "#ff9a3f",
  "#ff7a1a",
  "#f0c96b",
  "#ffd166",
  "#ff6b6b",
  "#ff7d9c",
  "#e0567a",
  "#c77dff",
  "#a78bfa",
  "#8b9dff",
  "#8cc8ff",
  "#4cc9f0",
  "#6fdcae",
  "#34d399",
  "#a5cfae",
  "#b8e986",
  "#ffffff",
  "#c6c6cc",
] as const;

export const UI_STORAGE_KEY = "pulse-ui";
export const UI_SLOTS_KEY = "pulse-ui-slots";

export const UI_MANAGED_VARS = [
  "--color-page",
  "--color-panel",
  "--color-card",
  "--color-composer",
  "--color-line",
  "--color-line-strong",
  "--color-active",
  "--color-ink",
  "--color-muted",
  "--color-faint",
  "--color-soft",
  "--color-field",
  "--color-elevated",
  "--color-accent",
  "--color-accent-soft",
  "--color-accent-ink",
  "--brand-glow",
  "--accent-glow",
  "--ui-glow-1",
  "--ui-glow-2",
  "--ui-glow-3",
  "--ui-surface-alpha",
  "--ui-glass-blur",
  "--ui-font",
  "--ui-bg-image",
  "--ui-bg-dim",
  "--ui-bg-blur",
  "--ui-chat-image",
  "--ui-chat-dim",
  "--ui-chat-blur",
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampSetting(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const number = typeof value === "number" ? value : Number(value);

  return Number.isFinite(number) ? Math.round(clamp(number, min, max)) : fallback;
}

export function normalizeHex(value: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());

  if (!match) {
    return null;
  }

  const hex =
    match[1].length === 3
      ? match[1]
          .split("")
          .map((char) => char + char)
          .join("")
      : match[1];

  return `#${hex.toLowerCase()}`;
}

function channels(hex: string): [number, number, number] {
  const value = normalizeHex(hex) ?? "#000000";

  return [
    parseInt(value.slice(1, 3), 16),
    parseInt(value.slice(3, 5), 16),
    parseInt(value.slice(5, 7), 16),
  ];
}

function toHex(value: number): string {
  return clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0");
}

/** Смешивает два цвета: amount — доля второго цвета (0…1). */
export function mixHex(from: string, to: string, amount: number): string {
  const [r1, g1, b1] = channels(from);
  const [r2, g2, b2] = channels(to);
  const ratio = clamp(amount, 0, 1);

  return `#${toHex(r1 + (r2 - r1) * ratio)}${toHex(g1 + (g2 - g1) * ratio)}${toHex(b1 + (b2 - b1) * ratio)}`;
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = channels(hex);

  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export type RgbColor = { r: number; g: number; b: number };
export type HsvColor = { h: number; s: number; v: number };

/** HEX → каналы 0…255. Непонятный код читается как чёрный. */
export function hexToRgb(hex: string): RgbColor {
  const [r, g, b] = channels(hex);

  return { r, g, b };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsv({ r, g, b }: RgbColor): HsvColor {
  const red = clamp(r, 0, 255) / 255;
  const green = clamp(g, 0, 255) / 255;
  const blue = clamp(b, 0, 255) / 255;

  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;

  let hue = 0;

  if (delta > 0) {
    if (max === red) {
      hue = ((green - blue) / delta) % 6;
    } else if (max === green) {
      hue = (blue - red) / delta + 2;
    } else {
      hue = (red - green) / delta + 4;
    }

    hue *= 60;

    if (hue < 0) {
      hue += 360;
    }
  }

  return { h: hue, s: max === 0 ? 0 : delta / max, v: max };
}

export function hsvToRgb({ h, s, v }: HsvColor): RgbColor {
  const hue = ((h % 360) + 360) % 360;
  const saturation = clamp(s, 0, 1);
  const value = clamp(v, 0, 1);

  const chroma = value * saturation;
  const secondary = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const offset = value - chroma;

  let channelsInRange: [number, number, number];

  if (hue < 60) {
    channelsInRange = [chroma, secondary, 0];
  } else if (hue < 120) {
    channelsInRange = [secondary, chroma, 0];
  } else if (hue < 180) {
    channelsInRange = [0, chroma, secondary];
  } else if (hue < 240) {
    channelsInRange = [0, secondary, chroma];
  } else if (hue < 300) {
    channelsInRange = [secondary, 0, chroma];
  } else {
    channelsInRange = [chroma, 0, secondary];
  }

  return {
    r: Math.round((channelsInRange[0] + offset) * 255),
    g: Math.round((channelsInRange[1] + offset) * 255),
    b: Math.round((channelsInRange[2] + offset) * 255),
  };
}

/**
 * Разбирает код цвета в любом привычном виде: `#a1b2c3`, `a1b2c3`,
 * `rgb(161, 178, 195)`, `rgba(…, 0.4)` или просто `161, 178, 195`.
 */
export function parseColorInput(value: string): string | null {
  const input = value.trim();

  if (!input) {
    return null;
  }

  const hex = normalizeHex(input);

  if (hex) {
    return hex;
  }

  const numeric = input
    .replace(/^rgba?\s*\(/i, "")
    .replace(/\)\s*$/, "");
  const parts = numeric.split(/[,;\s/]+/).filter(Boolean);

  if (parts.length < 3) {
    return null;
  }

  const values = parts.slice(0, 3).map((part) => Number(part));

  if (
    values.some(
      (channel) => !Number.isFinite(channel) || channel < 0 || channel > 255,
    )
  ) {
    return null;
  }

  return rgbToHex({ r: values[0], g: values[1], b: values[2] });
}

function paletteFromBase(base: string): Record<string, string> {
  const light = luminance(base) > 0.55;
  const towards = light ? "#000000" : "#ffffff";
  const ink = light ? mixHex(base, "#000000", 0.9) : mixHex(base, "#ffffff", 0.94);

  return {
    "--color-page": base,
    "--color-panel": mixHex(base, towards, 0.055),
    "--color-card": mixHex(base, towards, 0.085),
    "--color-composer": mixHex(base, towards, 0.105),
    "--color-field": mixHex(base, towards, 0.05),
    "--color-elevated": mixHex(base, towards, 0.12),
    "--color-active": mixHex(base, towards, 0.16),
    "--color-line": mixHex(base, towards, 0.2),
    "--color-line-strong": mixHex(base, towards, 0.28),
    "--color-ink": ink,
    "--color-soft": mixHex(ink, base, 0.18),
    "--color-muted": mixHex(ink, base, 0.45),
    "--color-faint": mixHex(ink, base, 0.62),
  };
}

export function resolveBackground(settings: UiSettings): string | null {
  if (settings.background === "theme") {
    return null;
  }

  if (settings.background === "custom") {
    return normalizeHex(settings.backgroundCustom);
  }

  return (
    UI_BACKGROUNDS.find((preset) => preset.id === settings.background)?.color ||
    null
  );
}

export function resolveAccent(settings: UiSettings): string | null {
  if (settings.accent === "theme") {
    return null;
  }

  if (settings.accent === "custom") {
    return normalizeHex(settings.accentCustom);
  }

  return UI_ACCENTS.find((preset) => preset.id === settings.accent)?.color || null;
}

export function buildUiVars(settings: UiSettings): Record<string, string> {
  const vars: Record<string, string> = {
    "--ui-surface-alpha": String(clamp(settings.surfaceOpacity, 40, 100) / 100),
    "--ui-glass-blur": `${clamp(settings.glassBlur, 6, 24)}px`,
  };

  const font = UI_FONTS.find((item) => item.id === settings.font);

  if (font && font.id !== "theme") {
    vars["--ui-font"] = font.stack;
  }

  if (isImageDataUrl(settings.backgroundImage)) {
    vars["--ui-bg-image"] = `url("${settings.backgroundImage}")`;
    vars["--ui-bg-dim"] = String(clamp(settings.backgroundDim, 0, 90) / 100);
    vars["--ui-bg-blur"] = `${clamp(settings.backgroundBlur, 0, 24)}px`;
  }

  if (isImageDataUrl(settings.chatBackgroundImage)) {
    vars["--ui-chat-image"] = `url("${settings.chatBackgroundImage}")`;
    vars["--ui-chat-dim"] = String(
      clamp(settings.chatBackgroundDim, 0, 90) / 100,
    );
    vars["--ui-chat-blur"] = `${clamp(settings.chatBackgroundBlur, 0, 24)}px`;
  }

  const base = resolveBackground(settings);
  const accent = resolveAccent(settings);

  if (base) {
    Object.assign(vars, paletteFromBase(base));

    const glow = accent ?? mixHex(base, "#ffffff", 0.5);

    vars["--ui-glow-1"] = withAlpha(glow, 0.16);
    vars["--ui-glow-2"] = withAlpha(mixHex(glow, base, 0.55), 0.09);
    vars["--ui-glow-3"] = withAlpha(mixHex(glow, base, 0.3), 0.14);
  }

  if (accent) {
    vars["--color-accent"] = accent;
    vars["--color-accent-soft"] = mixHex(accent, "#ffffff", 0.3);
    vars["--color-accent-ink"] =
      luminance(accent) > 0.55 ? "#140b03" : "#ffffff";
    vars["--brand-glow"] = withAlpha(accent, 0.42);
    vars["--accent-glow"] = withAlpha(accent, 0.8);
  }

  return vars;
}

export function buildUiProfile(settings: UiSettings): UiProfile {
  const merged: UiSettings = {
    ...DEFAULT_UI_SETTINGS,
    ...settings,
    // Настройка «закрепить интерфейс» убрана: правая колонка всегда статична.
    locked: true,
    font: normalizeFontId(settings.font),
    backgroundImage: isImageDataUrl(settings.backgroundImage)
      ? settings.backgroundImage
      : "",
    backgroundDim: clampSetting(settings.backgroundDim, 0, 90, 55),
    backgroundBlur: clampSetting(settings.backgroundBlur, 0, 24, 0),
    chatBackgroundImage: isImageDataUrl(settings.chatBackgroundImage)
      ? settings.chatBackgroundImage
      : "",
    chatBackgroundDim: clampSetting(settings.chatBackgroundDim, 0, 90, 58),
    chatBackgroundBlur: clampSetting(settings.chatBackgroundBlur, 0, 24, 0),
    railOrder:
      Array.isArray(settings.railOrder) && settings.railOrder.length > 0
        ? settings.railOrder
        : DEFAULT_UI_SETTINGS.railOrder,
    railScale: { ...DEFAULT_UI_SETTINGS.railScale, ...settings.railScale },
  };

  return { v: 1, settings: merged, vars: buildUiVars(merged) };
}

export function loadStoredProfile(): UiProfile | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(UI_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<UiProfile> | null;

    if (!parsed || typeof parsed !== "object" || !parsed.settings) {
      return null;
    }

    return buildUiProfile(parsed.settings);
  } catch {
    return null;
  }
}

export function slotsStorageKey(userId: string): string {
  return `${UI_SLOTS_KEY}:${userId}`;
}

export function loadSlots(userId: string): UiSlot[] {
  const empty: UiSlot[] = [null, null, null];

  if (typeof window === "undefined") {
    return empty;
  }

  try {
    const raw = window.localStorage.getItem(slotsStorageKey(userId));

    if (!raw) {
      return empty;
    }

    const parsed = JSON.parse(raw) as unknown;

    if (!Array.isArray(parsed)) {
      return empty;
    }

    return empty.map((_, index) => {
      const slot = parsed[index];

      if (!slot || typeof slot !== "object") {
        return null;
      }

      const candidate = slot as { profile?: Partial<UiProfile>; savedAt?: string };

      if (
        !candidate.profile ||
        typeof candidate.profile !== "object" ||
        !candidate.profile.settings
      ) {
        return null;
      }

      return {
        profile: buildUiProfile(candidate.profile.settings),
        savedAt:
          typeof candidate.savedAt === "string"
            ? candidate.savedAt
            : new Date().toISOString(),
      };
    });
  } catch {
    return empty;
  }
}
