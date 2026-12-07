"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCurrentUser } from "@/lib/auth";
import { formatRelativeTime } from "@/lib/format";
import { notify, removeNotification } from "@/lib/notifications";
import type { FeedComment } from "@/lib/posts";
import { isReportReason } from "@/lib/report-reasons";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type ComposerState = {
  error?: string;
  ok?: boolean;
  token?: number;
};

export type LikeState = {
  liked?: boolean;
  error?: string;
};

export type RepostState = {
  reposted?: boolean;
  error?: string;
};

export type CommentState = {
  error?: string;
  comment?: FeedComment;
  token?: number;
};

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
const MAX_MEDIA_FILES = 4;

async function uploadPostImage(
  supabase: SupabaseClient<Database>,
  userId: string,
  file: File,
): Promise<string | null> {
  const extension = MIME_EXTENSIONS[file.type];

  if (!extension || file.size > MAX_MEDIA_BYTES) {
    return null;
  }

  const path = `${userId}/${Date.now()}-${Math.random()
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

export async function createPost(
  _state: ComposerState,
  formData: FormData,
): Promise<ComposerState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const content = String(formData.get("content") ?? "").trim();
  const files = formData
    .getAll("media")
    .filter((value): value is File => value instanceof File && value.size > 0)
    .slice(0, MAX_MEDIA_FILES);

  if (!content && files.length === 0) {
    return { error: "Напишите что-нибудь или добавьте картинку." };
  }

  if (content.length > 5000) {
    return { error: "Пост слишком длинный: максимум 5000 символов." };
  }

  const supabase = await createClient();
  const mediaUrls: string[] = [];

  for (const file of files) {
    const url = await uploadPostImage(supabase, user.id, file);

    if (!url) {
      return {
        error:
          "Не удалось загрузить картинку. Поддерживаются JPG, PNG, WebP и GIF до 8 МБ.",
      };
    }

    mediaUrls.push(url);
  }

  const { error } = await supabase.from("posts").insert({
    author_id: user.id,
    content,
    media_urls: mediaUrls,
  });

  if (error) {
    return { error: "Не удалось опубликовать пост. Попробуйте ещё раз." };
  }

  revalidatePath("/");
  revalidatePath("/profile");

  return { ok: true, token: Date.now() };
}

export async function toggleLike(formData: FormData): Promise<LikeState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const postId = String(formData.get("postId") ?? "");

  if (!postId) {
    return { error: "Пост не найден." };
  }

  const supabase = await createClient();

  const [postResult, existingResult] = await Promise.all([
    supabase.from("posts").select("author_id").eq("id", postId).maybeSingle(),
    supabase
      .from("likes")
      .select("post_id")
      .eq("post_id", postId)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (existingResult.error) {
    return { error: "Не удалось поставить лайк." };
  }

  if (existingResult.data) {
    const { error } = await supabase
      .from("likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);

    if (error) {
      return { error: "Не удалось убрать лайк." };
    }

    if (postResult.data) {
      await removeNotification({
        userId: postResult.data.author_id,
        actorId: user.id,
        type: "like",
        postId,
      });
    }

    return { liked: false };
  }

  const { error } = await supabase.from("likes").insert({
    post_id: postId,
    user_id: user.id,
  });

  if (error) {
    return { error: "Не удалось поставить лайк." };
  }

  if (postResult.data) {
    await notify({
      userId: postResult.data.author_id,
      actorId: user.id,
      type: "like",
      postId,
    });
  }

  return { liked: true };
}

export async function toggleRepost(formData: FormData): Promise<RepostState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const postId = String(formData.get("postId") ?? "");

  if (!postId) {
    return { error: "Пост не найден." };
  }

  const supabase = await createClient();

  const [postResult, existingResult] = await Promise.all([
    supabase.from("posts").select("author_id").eq("id", postId).maybeSingle(),
    supabase
      .from("reposts")
      .select("post_id")
      .eq("post_id", postId)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (existingResult.error) {
    return { error: "Не удалось сделать репост." };
  }

  if (existingResult.data) {
    const { error } = await supabase
      .from("reposts")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);

    if (error) {
      return { error: "Не удалось убрать репост." };
    }

    if (postResult.data) {
      await removeNotification({
        userId: postResult.data.author_id,
        actorId: user.id,
        type: "repost",
        postId,
      });
    }

    return { reposted: false };
  }

  const { error } = await supabase.from("reposts").insert({
    post_id: postId,
    user_id: user.id,
  });

  if (error) {
    return { error: "Не удалось сделать репост." };
  }

  if (postResult.data) {
    await notify({
      userId: postResult.data.author_id,
      actorId: user.id,
      type: "repost",
      postId,
    });
  }

  return { reposted: true };
}

export async function createComment(
  formData: FormData,
): Promise<CommentState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const postId = String(formData.get("postId") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const replyToId = String(formData.get("replyToId") ?? "").trim();

  if (!postId) {
    return { error: "Пост не найден." };
  }

  if (!content) {
    return { error: "Напишите комментарий." };
  }

  if (content.length > 2000) {
    return { error: "Комментарий слишком длинный: максимум 2000 символов." };
  }

  const supabase = await createClient();
  const postResult = await supabase
    .from("posts")
    .select("author_id")
    .eq("id", postId)
    .maybeSingle();

  let replyTarget: {
    id: string;
    content: string;
    author_id: string;
  } | null = null;
  let replyAuthorName = "Пользователь";

  if (replyToId) {
    const { data: target } = await supabase
      .from("comments")
      .select("id, content, author_id")
      .eq("id", replyToId)
      .eq("post_id", postId)
      .maybeSingle();

    if (target) {
      replyTarget = target;

      const { data: author } = await supabase
        .from("profiles")
        .select("username, display_name")
        .eq("id", target.author_id)
        .maybeSingle();

      replyAuthorName =
        author?.display_name?.trim() || author?.username || "Пользователь";
    }
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: postId,
      author_id: user.id,
      content,
      reply_to_id: replyTarget?.id ?? null,
    })
    .select("id, content, created_at")
    .single();

  if (error || !data) {
    return {
      error: replyTarget
        ? "Не удалось ответить на комментарий. Попробуйте ещё раз."
        : "Не удалось отправить комментарий. Попробуйте ещё раз.",
    };
  }

  if (postResult.data) {
    await notify({
      userId: postResult.data.author_id,
      actorId: user.id,
      type: "comment",
      postId,
      preview: content,
    });
  }

  if (
    replyTarget &&
    replyTarget.author_id !== user.id &&
    replyTarget.author_id !== postResult.data?.author_id
  ) {
    await notify({
      userId: replyTarget.author_id,
      actorId: user.id,
      type: "comment",
      postId,
      preview: content,
    });
  }

  return {
    comment: {
      id: data.id,
      content: data.content,
      timeLabel: formatRelativeTime(data.created_at),
      author: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        isAdmin: user.isAdmin,
      },
      replyTo: replyTarget
        ? {
            id: replyTarget.id,
            authorName: replyAuthorName,
            content: replyTarget.content,
          }
        : null,
    },
    token: Date.now(),
  };
}

export async function deletePost(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const postId = String(formData.get("postId") ?? "");

  if (!postId) {
    return { error: "Пост не найден." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", postId)
    .eq("author_id", user.id);

  if (error) {
    return { error: "Не удалось удалить пост." };
  }

  revalidatePath("/");
  revalidatePath("/profile");

  return { ok: true };
}

/** Удаляет комментарий. Доступно автору комментария. */
export async function deleteComment(
  commentId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!commentId) {
    return { error: "Комментарий не найден." };
  }

  const supabase = await createClient();
  const { data: comment } = await supabase
    .from("comments")
    .select("post_id, author_id")
    .eq("id", commentId)
    .maybeSingle();

  if (!comment || comment.author_id !== user.id) {
    return { error: "Можно удалить только свой комментарий." };
  }

  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .eq("author_id", user.id);

  if (error) {
    return { error: "Не удалось удалить комментарий." };
  }

  revalidatePath("/");
  revalidatePath(`/post/${comment.post_id}`);

  return { ok: true };
}

/** Отправляет жалобу на пост. Повторная жалоба обновляет причину. */
export async function reportPost(
  postId: string,
  reason: string,
  details: string,
): Promise<{ ok?: boolean; error?: string }> {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Войдите, чтобы пожаловаться." };
  }

  if (!postId || !isReportReason(reason)) {
    return { error: "Не удалось отправить жалобу." };
  }

  if (details.length > 1000) {
    return { error: "Комментарий к жалобе слишком длинный." };
  }

  const supabase = await createClient();
  const { data: post } = await supabase
    .from("posts")
    .select("author_id")
    .eq("id", postId)
    .maybeSingle();

  if (!post) {
    return { error: "Пост уже удалён." };
  }

  if (post.author_id === user.id) {
    return { error: "Нельзя пожаловаться на свой пост." };
  }

  const { error } = await supabase.from("post_reports").upsert(
    {
      post_id: postId,
      reporter_id: user.id,
      reason,
      details: details.trim() || null,
      status: "open",
      created_at: new Date().toISOString(),
    },
    { onConflict: "post_id,reporter_id" },
  );

  if (error) {
    return {
      error:
        "Не удалось отправить жалобу. Возможно, миграция базы ещё не применена.",
    };
  }

  revalidatePath("/admin");

  return { ok: true };
}
