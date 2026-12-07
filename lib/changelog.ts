import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

export type ChangelogChangeKind = "added" | "fixed" | "improved";

export type ChangelogChange = {
  kind: ChangelogChangeKind;
  text: string;
};

export type ChangelogEntry = {
  id: string;
  version: string;
  date: string;
  dateTime: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  changes: ChangelogChange[];
};

const KINDS: ChangelogChangeKind[] = ["added", "fixed", "improved"];

const DATE_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatChangelogDate(value: string): string {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "" : DATE_FORMATTER.format(date);
}

/**
 * Записи, которые показываются до применения миграции или если таблица пуста.
 */
const FALLBACK_ENTRIES: ChangelogEntry[] = [
  {
    id: "fallback-0.2.0",
    version: "0.2.0",
    date: formatChangelogDate("2026-10-27T12:00:00Z"),
    dateTime: "2026-10-27T12:00:00Z",
    title: "Картинки без обрезки, эмодзи и тихие уведомления",
    summary:
      "Обновление ленты, композера и чатов: фото в постах выглядят аккуратно в любом формате, а мелкие раздражители убраны.",
    imageUrl: null,
    changes: [
      {
        kind: "fixed",
        text: "Фото в ленте больше не обрезаются: единая рамка для портретных, квадратных и панорамных кадров, изображение показывается целиком.",
      },
      {
        kind: "fixed",
        text: "Лимит на фото поста поднят с 1 МБ до 8 МБ на изображение — можно прикрепить до 4 штук.",
      },
      {
        kind: "added",
        text: "Эмодзи-пикер в композере и чатах: вставка по курсору, можно добавить несколько эмодзи подряд.",
      },
      {
        kind: "added",
        text: "Звук входящего сообщения и счётчик непрочитанных на вкладке «Чаты».",
      },
      {
        kind: "added",
        text: "Две темы на выбор: «Хэллоуин» (по умолчанию) и «Классика».",
      },
      {
        kind: "fixed",
        text: "Сообщения больше не дублируются в уведомлениях — непрочитанное видно только в «Чатах».",
      },
      {
        kind: "improved",
        text: "Превью картинок в композере теперь совпадает с тем, как пост выглядит в ленте.",
      },
      {
        kind: "improved",
        text: "Ускорены загрузка ленты и профиля, стабильнее работают постоянные ссылки, репосты и комментарии.",
      },
      {
        kind: "improved",
        text: "Убраны лишние праздничные блоки — осталась только тема «Хэллоуин».",
      },
    ],
  },
];

type ChangelogRow = {
  id: string;
  version: string;
  title: string;
  summary: string;
  changes: Json;
  published_at: string;
  image_url?: string | null;
};

const BASE_SELECT = "id, version, title, summary, changes, published_at";
const FULL_SELECT = `${BASE_SELECT}, image_url`;

function isKind(value: unknown): value is ChangelogChangeKind {
  return (
    typeof value === "string" && KINDS.includes(value as ChangelogChangeKind)
  );
}

/** Обложка хранится ссылкой на публичный файл в Storage. */
function parseImageUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const url = value.trim();

  if (!url || url.length > 500 || !/^https?:\/\//i.test(url)) {
    return null;
  }

  return url;
}

function parseChanges(value: Json | null): ChangelogChange[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const changes: ChangelogChange[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      continue;
    }

    const kind = item.kind;
    const text = item.text;

    if (!isKind(kind) || typeof text !== "string" || !text.trim()) {
      continue;
    }

    changes.push({ kind, text: text.trim() });
  }

  return changes;
}

function mapRow(row: ChangelogRow): ChangelogEntry {
  return {
    id: row.id,
    version: row.version,
    date: formatChangelogDate(row.published_at),
    dateTime: row.published_at,
    title: row.title,
    summary: row.summary,
    imageUrl: parseImageUrl(row.image_url),
    changes: parseChanges(row.changes),
  };
}

export async function getChangelogEntries(limit = 30): Promise<ChangelogEntry[]> {
  if (!isSupabaseConfigured()) {
    return FALLBACK_ENTRIES;
  }

  try {
    const supabase = await createClient();
    const query = (columns: string) =>
      supabase
        .from("changelog_entries")
        .select(columns)
        .order("published_at", { ascending: false })
        .limit(limit)
        .returns<ChangelogRow[]>();

    const full = await query(FULL_SELECT);

    if (!full.error && full.data && full.data.length > 0) {
      return full.data.map(mapRow);
    }

    // Миграция с обложкой может быть ещё не применена — читаем без неё.
    if (full.error) {
      const basic = await query(BASE_SELECT);

      if (!basic.error && basic.data && basic.data.length > 0) {
        return basic.data.map(mapRow);
      }
    }

    return FALLBACK_ENTRIES;
  } catch {
    return FALLBACK_ENTRIES;
  }
}

export async function getLatestVersion(): Promise<string> {
  if (!isSupabaseConfigured()) {
    return FALLBACK_ENTRIES[0]?.version ?? "0.0.0";
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("changelog_entries")
      .select("version")
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    return data?.version ?? FALLBACK_ENTRIES[0]?.version ?? "0.0.0";
  } catch {
    return FALLBACK_ENTRIES[0]?.version ?? "0.0.0";
  }
}

/** Следующая минорная версия для подсказки в форме администратора. */
export function nextVersion(version?: string | null): string {
  const match = version?.match(/^(\d+)\.(\d+)/);

  if (!match) {
    return "1.0.0";
  }

  return `${match[1]}.${Number(match[2]) + 1}.0`;
}
