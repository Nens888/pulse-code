"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type ProfileState = {
  error?: string;
  ok?: boolean;
  token?: number;
};

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

type UploadResult = { url: string } | { error: string };

async function uploadImage(
  supabase: SupabaseClient<Database>,
  bucket: "avatars" | "covers",
  userId: string,
  file: File,
  maxBytes: number,
  label: string,
): Promise<UploadResult> {
  const extension = MIME_EXTENSIONS[file.type];

  if (!extension) {
    return { error: `${label}: поддерживаются JPG, PNG, WebP и GIF.` };
  }

  if (file.size > maxBytes) {
    return {
      error: `${label}: размер файла не должен превышать ${Math.round(
        maxBytes / (1024 * 1024),
      )} МБ.`,
    };
  }

  const path = `${userId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${extension}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    return {
      error: `${label}: не удалось загрузить файл. Проверьте настройки Storage.`,
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path);

  return { url: publicUrl };
}

export async function updateProfile(
  _state: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const displayName = String(formData.get("displayName") ?? "")
    .replace(/\s+/g, " ")
    .trim();

  if (!displayName) {
    return { error: "Введите имя профиля." };
  }

  if (displayName.startsWith("@")) {
    return { error: "Имя профиля не должно начинаться с @." };
  }

  if (displayName.length > 50) {
    return { error: "Имя профиля должно быть короче 50 символов." };
  }

  const rawBio = formData.get("bio");
  const bio = rawBio === null ? null : String(rawBio).trim();

  if (bio !== null && bio.length > 160) {
    return { error: "Описание профиля должно быть короче 160 символов." };
  }

  const updates: Database["public"]["Tables"]["profiles"]["Update"] = {
    display_name: displayName,
  };

  if (bio !== null) {
    updates.bio = bio || null;
  }

  const supabase = await createClient();
  const avatar = formData.get("avatar");
  const cover = formData.get("cover");

  if (avatar instanceof File && avatar.size > 0) {
    const result = await uploadImage(
      supabase,
      "avatars",
      user.id,
      avatar,
      2 * 1024 * 1024,
      "Аватар",
    );

    if ("error" in result) {
      return { error: result.error };
    }

    updates.avatar_url = result.url;
  }

  if (cover instanceof File && cover.size > 0) {
    const result = await uploadImage(
      supabase,
      "covers",
      user.id,
      cover,
      6 * 1024 * 1024,
      "Шапка",
    );

    if ("error" in result) {
      return { error: result.error };
    }

    updates.cover_url = result.url;
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { error: "Не удалось сохранить профиль. Попробуйте ещё раз." };
  }

  if (!updated) {
    const { error: insertError } = await supabase.from("profiles").insert({
      id: user.id,
      username: user.username,
      display_name: displayName,
      bio: updates.bio ?? null,
      avatar_url: updates.avatar_url ?? user.avatarUrl,
      cover_url: updates.cover_url ?? user.coverUrl,
    });

    if (insertError) {
      return { error: "Не удалось сохранить профиль. Попробуйте ещё раз." };
    }
  }

  await supabase.auth.updateUser({
    data: { display_name: displayName, bio: updates.bio ?? undefined },
  });

  revalidatePath("/", "layout");

  return { ok: true, token: Date.now() };
}
