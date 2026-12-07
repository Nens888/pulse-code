"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  CHAT_MEDIA_BUCKET,
  type ChatAttachmentType,
  attachmentTypeForPath,
} from "@/lib/chat-media";
import { isChatReactionEmoji } from "@/lib/chat-reactions";
import {
  aggregateReactions,
  getChatMessagesAround,
  getChatMessagesResult,
  messagePreview,
  searchChatMessages,
  type ChatMessage,
  type ChatReaction,
  type ChatSearchHit,
} from "@/lib/chats";
import { formatRelativeTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type MessageState = {
  error?: string;
  message?: ChatMessage;
};

export type ChatMutationResult = { ok: true } | { error: string };

export type ReactionResult =
  | { reactions: ChatReaction[] }
  | { error: string };

export type PinResult = { pinned: boolean } | { error: string };

/**
 * Вложение загружается из браузера в бакет chat-media, а сюда приходит путь
 * внутри папки автора. Проверяем её, чтобы нельзя было подставить чужой файл.
 */
function resolveAttachment(
  supabase: SupabaseClient<Database>,
  userId: string,
  rawPath: string,
  rawType: string,
): { url: string; type: ChatAttachmentType } | null {
  if (rawType !== "image" && rawType !== "video") {
    return null;
  }

  const path = rawPath.trim();

  if (
    !path.startsWith(`${userId}/`) ||
    path.includes("..") ||
    !/^[A-Za-z0-9/_.-]+$/.test(path) ||
    attachmentTypeForPath(path) !== rawType
  ) {
    return null;
  }

  const { data } = supabase.storage.from(CHAT_MEDIA_BUCKET).getPublicUrl(path);

  return data.publicUrl ? { url: data.publicUrl, type: rawType } : null;
}

export async function sendMessage(formData: FormData): Promise<MessageState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const recipientId = String(formData.get("recipientId") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const attachmentPath = String(formData.get("attachmentPath") ?? "");
  const attachmentType = String(formData.get("attachmentType") ?? "");
  const replyToId = String(formData.get("replyToId") ?? "").trim();

  if (!recipientId || recipientId === user.id) {
    return { error: "Получатель не найден." };
  }

  if (!content && !attachmentPath) {
    return { error: "Напишите сообщение или прикрепите фото или видео." };
  }

  if (content.length > 4000) {
    return { error: "Сообщение слишком длинное: максимум 4000 символов." };
  }

  const supabase = await createClient();
  const attachment = attachmentPath
    ? resolveAttachment(supabase, user.id, attachmentPath, attachmentType)
    : null;

  if (attachmentPath && !attachment) {
    return { error: "Не удалось прикрепить файл. Попробуйте ещё раз." };
  }

  let replyTarget: {
    id: string;
    sender_id: string;
    content: string;
    attachment_type: "image" | "video" | null;
  } | null = null;

  if (replyToId) {
    const { data: target } = await supabase
      .from("messages")
      .select("id, sender_id, recipient_id, content, attachment_type")
      .eq("id", replyToId)
      .maybeSingle();

    const belongsToThread =
      target &&
      ((target.sender_id === user.id &&
        target.recipient_id === recipientId) ||
        (target.sender_id === recipientId &&
          target.recipient_id === user.id));

    if (belongsToThread) {
      replyTarget = {
        id: target.id,
        sender_id: target.sender_id,
        content: target.content,
        attachment_type: target.attachment_type,
      };
    }
  }

  const payload: Database["public"]["Tables"]["messages"]["Insert"] = {
    sender_id: user.id,
    recipient_id: recipientId,
    content,
  };

  if (replyTarget) {
    payload.reply_to_id = replyTarget.id;
  }

  if (attachment) {
    payload.attachment_url = attachment.url;
    payload.attachment_type = attachment.type;
  }

  const { data, error } = await supabase
    .from("messages")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    return { error: "Не удалось отправить сообщение." };
  }

  revalidatePath("/chats");

  return {
    message: {
      id: data.id,
      content: data.content,
      timeLabel: formatRelativeTime(data.created_at),
      createdAt: data.created_at,
      senderId: data.sender_id,
      mine: true,
      attachmentUrl: data.attachment_url ?? null,
      attachmentType: data.attachment_type ?? null,
      reactions: [],
      replyTo: replyTarget
        ? {
            id: replyTarget.id,
            content: messagePreview(
              replyTarget.content,
              replyTarget.attachment_type,
            ),
            attachmentType: replyTarget.attachment_type,
            mine: replyTarget.sender_id === user.id,
          }
        : null,
      pinned: false,
      pinnedAt: null,
    },
  };
}

export async function markThreadRead(partnerId: string): Promise<void> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();

  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", user.id)
    .eq("sender_id", partnerId)
    .is("read_at", null);

  revalidatePath("/chats");
  revalidatePath("/", "layout");
}

export async function fetchThreadMessages(
  partnerId: string,
): Promise<ChatMessage[] | null> {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const result = await getChatMessagesResult(user.id, partnerId, 200);

  return result.ok ? result.messages : null;
}

export type ChatSearchResult = { hits: ChatSearchHit[] } | { error: string };

/** Ищет текст в диалоге: только сообщения этой пары и не скрытые «у себя». */
export async function searchThreadMessages(
  partnerId: string,
  query: string,
): Promise<ChatSearchResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Войдите в аккаунт." };
  }

  const trimmed = query.trim();

  if (trimmed.length < 2) {
    return { hits: [] };
  }

  if (trimmed.length > 120) {
    return { error: "Слишком длинный запрос: максимум 120 символов." };
  }

  if (!partnerId || partnerId === user.id) {
    return { error: "Диалог не найден." };
  }

  return { hits: await searchChatMessages(user.id, partnerId, trimmed) };
}

/**
 * Подгружает сообщения вокруг найденного, если оно не попало в последнее окно.
 * Возвращает `null`, когда дотянуться не получилось.
 */
export async function fetchThreadContext(
  partnerId: string,
  messageId: string,
): Promise<ChatMessage[] | null> {
  const user = await getCurrentUser();

  if (!user || !partnerId || partnerId === user.id) {
    return null;
  }

  const messages = await getChatMessagesAround(user.id, partnerId, messageId);

  return messages.length > 0 ? messages : null;
}

/** Удаляет сообщение у обоих собеседников. Доступно только автору. */
export async function deleteMessageForEveryone(
  messageId: string,
): Promise<ChatMutationResult> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("messages")
    .delete()
    .eq("id", messageId)
    .eq("sender_id", user.id);

  if (error) {
    return { error: "Не удалось удалить сообщение." };
  }

  revalidatePath("/chats");
  revalidatePath("/", "layout");

  return { ok: true };
}

/** Скрывает сообщение только у себя — у собеседника оно остаётся. */
export async function hideMessage(
  messageId: string,
): Promise<ChatMutationResult> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("message_hidden").upsert(
    { message_id: messageId, user_id: user.id },
    { onConflict: "message_id,user_id", ignoreDuplicates: true },
  );

  if (error) {
    return { error: "Не удалось удалить сообщение." };
  }

  revalidatePath("/chats");
  revalidatePath("/", "layout");

  return { ok: true };
}

/** Убирает всю переписку из списка чатов у себя. */
export async function hideConversation(
  partnerId: string,
): Promise<ChatMutationResult> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("hide_conversation", {
    partner: partnerId,
  });

  if (error) {
    return { error: "Не удалось удалить диалог." };
  }

  revalidatePath("/chats");
  revalidatePath("/", "layout");

  return { ok: true };
}

/** Удаляет всю переписку у обоих собеседников. */
export async function deleteConversation(
  partnerId: string,
): Promise<ChatMutationResult> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_conversation", {
    partner: partnerId,
  });

  if (error) {
    return { error: "Не удалось удалить диалог." };
  }

  revalidatePath("/chats");
  revalidatePath("/", "layout");

  return { ok: true };
}

/** Ставит или снимает реакцию и возвращает актуальные счётчики сообщения. */
export async function toggleMessageReaction(
  messageId: string,
  emoji: string,
): Promise<ReactionResult> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!isChatReactionEmoji(emoji)) {
    return { error: "Неизвестная реакция." };
  }

  const supabase = await createClient();
  const { data: existing, error: lookupError } = await supabase
    .from("message_reactions")
    .select("emoji")
    .eq("message_id", messageId)
    .eq("user_id", user.id)
    .eq("emoji", emoji)
    .maybeSingle();

  if (lookupError) {
    return { error: "Не удалось поставить реакцию." };
  }

  const { error } = existing
    ? await supabase
        .from("message_reactions")
        .delete()
        .eq("message_id", messageId)
        .eq("user_id", user.id)
        .eq("emoji", emoji)
    : await supabase.from("message_reactions").insert({
        message_id: messageId,
        user_id: user.id,
        emoji,
      });

  if (error) {
    return { error: "Не удалось поставить реакцию." };
  }

  const { data } = await supabase
    .from("message_reactions")
    .select("message_id, user_id, emoji")
    .eq("message_id", messageId)
    .order("created_at", { ascending: true });

  const reactions = aggregateReactions(data ?? [], user.id).get(messageId) ?? [];

  return { reactions };
}

/** Закрепляет или открепляет диалог в личном списке чатов. */
export async function toggleConversationPin(
  partnerId: string,
  pinned: boolean,
): Promise<PinResult> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!partnerId || partnerId === user.id) {
    return { error: "Диалог не найден." };
  }

  const supabase = await createClient();
  const { error } = pinned
    ? await supabase
        .from("conversation_pins")
        .upsert(
          { user_id: user.id, partner_id: partnerId },
          { onConflict: "user_id,partner_id", ignoreDuplicates: true },
        )
    : await supabase
        .from("conversation_pins")
        .delete()
        .eq("user_id", user.id)
        .eq("partner_id", partnerId);

  if (error) {
    return {
      error: "Не удалось изменить закрепление. Примените миграцию базы.",
    };
  }

  revalidatePath("/chats");

  return { pinned };
}

/** Закрепляет или открепляет сообщение внутри диалога. */
export async function toggleMessagePin(
  messageId: string,
  pinned: boolean,
): Promise<PinResult> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: message } = await supabase
    .from("messages")
    .select("id")
    .eq("id", messageId)
    .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .maybeSingle();

  if (!message) {
    return { error: "Сообщение не найдено." };
  }

  const { error } = pinned
    ? await supabase
        .from("message_pins")
        .upsert(
          { message_id: messageId, pinned_by: user.id },
          { onConflict: "message_id", ignoreDuplicates: true },
        )
    : await supabase
        .from("message_pins")
        .delete()
        .eq("message_id", messageId);

  if (error) {
    return {
      error: "Не удалось изменить закрепление. Примените миграцию базы.",
    };
  }

  revalidatePath("/chats");

  return { pinned };
}
