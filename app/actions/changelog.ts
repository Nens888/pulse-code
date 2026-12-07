"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCurrentUser } from "@/lib/auth";
import type { ChangelogChange } from "@/lib/changelog";
import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/types/database";

export type ChangelogState = {
  error?: string;
  ok?: boolean;
  token?: number;
};

const MAX_CHANGES = 30;
const MAX_CHANGE_LENGTH = 300;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Обложка записи лежит в том же публичном бакете, что и картинки постов. */
async function uploadCover(
  supabase: SupabaseClient<Database>,
  userId: string,
  file: File,
): Promise<string | null> {
  const extension = IMAGE_EXTENSIONS[file.type];

  if (!extension || file.size > MAX_IMAGE_BYTES) {
    return null;
  }

  const path = `${userId}/changelog-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${extension}`;

  const { error } = await supabase.storage.from("media").upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    return null;
  }

  return supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
}

function readLines(
  formData: FormData,
  kind: ChangelogChange["kind"],
): ChangelogChange[] {
  return String(formData.get(kind) ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-–—•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, MAX_CHANGES)
    .map((text) => ({ kind, text: text.slice(0, MAX_CHANGE_LENGTH) }));
}

export async function createChangelogEntry(
  _state: ChangelogState,
  formData: FormData,
): Promise<ChangelogState> {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Войдите в аккаунт." };
  }

  if (!user.isAdmin) {
    return { error: "Создавать записи devblog может только администратор." };
  }

  const version = String(formData.get("version") ?? "")
    .trim()
    .replace(/^v/i, "");
  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const changes = [
    ...readLines(formData, "added"),
    ...readLines(formData, "fixed"),
    ...readLines(formData, "improved"),
  ];

  const coverEntry = formData.get("image");
  const cover =
    coverEntry instanceof File && coverEntry.size > 0 ? coverEntry : null;

  if (cover && (!IMAGE_EXTENSIONS[cover.type] || cover.size > MAX_IMAGE_BYTES)) {
    return { error: "Обложка: JPG, PNG, WebP или GIF до 8 МБ." };
  }

  if (!version || version.length > 24) {
    return { error: "Укажите версию: от 1 до 24 символов." };
  }

  if (!title || title.length > 140) {
    return { error: "Заголовок обязателен: до 140 символов." };
  }

  if (summary.length > 500) {
    return { error: "Краткое описание — не больше 500 символов." };
  }

  if (changes.length === 0) {
    return { error: "Добавьте хотя бы одно изменение." };
  }

  if (changes.length > MAX_CHANGES) {
    return { error: `Не больше ${MAX_CHANGES} пунктов за раз.` };
  }

  const supabase = await createClient();
  let imageUrl: string | null = null;

  if (cover) {
    imageUrl = await uploadCover(supabase, user.id, cover);

    if (!imageUrl) {
      return {
        error:
          "Не удалось загрузить обложку. Проверьте, что бакет media доступен, а файл не больше 8 МБ.",
      };
    }
  }

  const { error } = await supabase.from("changelog_entries").insert({
    version,
    title,
    summary,
    // Дата публикации ставится базой данных: published_at default now().
    changes: changes as unknown as Json,
    image_url: imageUrl,
    created_by: user.id,
  });

  if (error) {
    return {
      error:
        "Не удалось сохранить запись. Проверьте, что миграции admin_and_changelog и changelog_image применены.",
    };
  }

  revalidatePath("/changelog");
  revalidatePath("/settings");

  return { ok: true, token: Date.now() };
}
