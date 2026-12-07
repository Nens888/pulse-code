"use server";

import { getCurrentUser } from "@/lib/auth";
import {
  AI_DEFAULT_TITLE,
  AI_MAX_INPUT_CHARS,
  AI_MAX_SAVED_CHARS,
  type AiConversation,
  type AiConversationView,
  type AiMessage,
  type AiRole,
} from "@/lib/ai";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type ConversationRow =
  Database["public"]["Tables"]["ai_conversations"]["Row"];
type MessageRow = Database["public"]["Tables"]["ai_messages"]["Row"];

type ConversationSummary = Pick<
  ConversationRow,
  "id" | "title" | "created_at" | "updated_at"
>;
type MessageSummary = Pick<
  MessageRow,
  "id" | "role" | "content" | "created_at"
>;

function mapConversation(row: ConversationSummary): AiConversation {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapMessage(row: MessageSummary): AiMessage {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
  };
}

/** Список диалогов текущего пользователя, свежие сверху. */
export async function listAiConversations(): Promise<AiConversation[]> {
  const user = await getCurrentUser();

  if (!user) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_conversations")
    .select("id, title, created_at, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(60);

  if (error) {
    console.error("[pulse-ai] list failed", error.message);
    return [];
  }

  return (data ?? []).map(mapConversation);
}

/** Диалог вместе с последними сообщениями. */
export async function getAiConversation(
  conversationId: string,
): Promise<AiConversationView | null> {
  const user = await getCurrentUser();

  if (!user || !conversationId) {
    return null;
  }

  const supabase = await createClient();
  const { data: conversation, error: conversationError } = await supabase
    .from("ai_conversations")
    .select("id, title, created_at, updated_at")
    .eq("id", conversationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (conversationError || !conversation) {
    if (conversationError) {
      console.error("[pulse-ai] conversation failed", conversationError.message);
    }

    return null;
  }

  const { data: messages, error: messagesError } = await supabase
    .from("ai_messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (messagesError) {
    console.error("[pulse-ai] messages failed", messagesError.message);
    return null;
  }

  return {
    conversation: mapConversation(conversation),
    messages: (messages ?? []).reverse().map(mapMessage),
  };
}

/** Создаёт пустой диалог; заголовок приходит из первого сообщения. */
export async function startAiConversation(
  title: string,
): Promise<AiConversation | null> {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const cleanTitle =
    title.trim().replace(/\s+/g, " ").slice(0, 80) || AI_DEFAULT_TITLE;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_conversations")
    .insert({ user_id: user.id, title: cleanTitle })
    .select("id, title, created_at, updated_at")
    .single();

  if (error || !data) {
    console.error("[pulse-ai] create failed", error?.message);
    return null;
  }

  return mapConversation(data);
}

/** Добавляет реплику и поднимает диалог в списке. */
export async function appendAiMessage(
  conversationId: string,
  role: AiRole,
  content: string,
): Promise<AiMessage | null> {
  const user = await getCurrentUser();

  if (!user || !conversationId) {
    return null;
  }

  if (role !== "user" && role !== "assistant") {
    return null;
  }

  const cleanContent = content.trim();
  const limit = role === "user" ? AI_MAX_INPUT_CHARS : AI_MAX_SAVED_CHARS;

  if (!cleanContent || cleanContent.length > limit) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_messages")
    .insert({
      conversation_id: conversationId,
      user_id: user.id,
      role,
      content: cleanContent,
    })
    .select("id, role, content, created_at")
    .single();

  if (error || !data) {
    console.error("[pulse-ai] append failed", error?.message);
    return null;
  }

  await supabase
    .from("ai_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", user.id);

  return mapMessage(data);
}

/** Удаляет диалог и все его сообщения (каскадом). */
export async function deleteAiConversation(
  conversationId: string,
): Promise<boolean> {
  const user = await getCurrentUser();

  if (!user || !conversationId) {
    return false;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("ai_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", user.id);

  if (error) {
    console.error("[pulse-ai] delete failed", error.message);
    return false;
  }

  return true;
}
