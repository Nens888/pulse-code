import { messagePreview } from "@/lib/chat-preview";
import { formatRelativeTime } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

type Supabase = SupabaseClient<Database>;

export type ChatPartner = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
};

export type Conversation = {
  partner: ChatPartner;
  lastMessage: string;
  timeLabel: string;
  unread: number;
  pinned: boolean;
};

export type ChatReaction = {
  emoji: string;
  count: number;
  mine: boolean;
};

export type ChatReplyPreview = {
  id: string;
  content: string;
  attachmentType: "image" | "video" | null;
  mine: boolean;
};

export type ChatMessage = {
  id: string;
  content: string;
  timeLabel: string;
  createdAt: string;
  senderId: string;
  mine: boolean;
  attachmentUrl: string | null;
  attachmentType: "image" | "video" | null;
  reactions: ChatReaction[];
  replyTo: ChatReplyPreview | null;
  pinned: boolean;
  pinnedAt: string | null;
};

type ReactionRow = {
  message_id: string;
  user_id: string;
  emoji: string;
};

type MessageRow = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  attachment_url?: string | null;
  attachment_type?: "image" | "video" | null;
  reply_to_id?: string | null;
  created_at: string;
  read_at: string | null;
};

type PartnerRow = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  is_admin: boolean | null;
};

function toPartner(row: PartnerRow): ChatPartner {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name?.trim() || row.username,
    avatarUrl: row.avatar_url,
    isAdmin: Boolean(row.is_admin),
  };
}

export { messagePreview } from "@/lib/chat-preview";

/** Собирает реакции по сообщениям: количество и отметку «моя». */
export function aggregateReactions(
  rows: ReactionRow[],
  userId: string,
): Map<string, ChatReaction[]> {
  const byMessage = new Map<
    string,
    Map<string, { count: number; mine: boolean }>
  >();

  for (const row of rows) {
    const byEmoji = byMessage.get(row.message_id) ?? new Map();
    const entry = byEmoji.get(row.emoji) ?? { count: 0, mine: false };

    entry.count += 1;
    entry.mine = entry.mine || row.user_id === userId;
    byEmoji.set(row.emoji, entry);
    byMessage.set(row.message_id, byEmoji);
  }

  const result = new Map<string, ChatReaction[]>();

  for (const [messageId, byEmoji] of byMessage) {
    result.set(
      messageId,
      Array.from(byEmoji, ([emoji, entry]) => ({ emoji, ...entry })),
    );
  }

  return result;
}

async function loadHiddenIds(
  supabase: Supabase,
  userId: string,
): Promise<Set<string>> {
  const { data } = await supabase
    .from("message_hidden")
    .select("message_id")
    .eq("user_id", userId)
    .limit(1000);

  return new Set((data ?? []).map((row) => row.message_id));
}

async function loadReactions(
  supabase: Supabase,
  messageIds: string[],
  userId: string,
): Promise<Map<string, ChatReaction[]>> {
  if (messageIds.length === 0) {
    return new Map();
  }

  const { data } = await supabase
    .from("message_reactions")
    .select("message_id, user_id, emoji")
    .in("message_id", messageIds)
    .order("created_at", { ascending: true });

  return aggregateReactions(data ?? [], userId);
}

export async function getConversations(userId: string): Promise<Conversation[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(300)
    .returns<MessageRow[]>();

  if (error || !data || data.length === 0) {
    return [];
  }

  const hidden = await loadHiddenIds(supabase, userId);
  const { data: pinRows } = await supabase
    .from("conversation_pins")
    .select("partner_id, created_at")
    .eq("user_id", userId);
  const pins = new Map(
    (pinRows ?? []).map((row) => [row.partner_id, row.created_at]),
  );
  const byPartner = new Map<
    string,
    { row: MessageRow; unread: number }
  >();

  for (const row of data) {
    if (hidden.has(row.id)) {
      continue;
    }

    const partnerId = row.sender_id === userId ? row.recipient_id : row.sender_id;

    if (!partnerId || partnerId === userId) {
      continue;
    }

    const existing = byPartner.get(partnerId);
    const unreadIncrement =
      row.recipient_id === userId && !row.read_at ? 1 : 0;

    if (!existing) {
      byPartner.set(partnerId, { row, unread: unreadIncrement });
    } else {
      existing.unread += unreadIncrement;
    }
  }

  const partnerIds = Array.from(byPartner.keys());
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, is_admin")
    .in("id", partnerIds)
    .returns<PartnerRow[]>();

  if (profilesError || !profiles) {
    return [];
  }

  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));

  const conversations = partnerIds
    .map((partnerId) => {
      const entry = byPartner.get(partnerId);
      const profile = profilesById.get(partnerId);

      if (!entry || !profile) {
        return null;
      }

      return {
        partner: toPartner(profile),
        lastMessage: messagePreview(entry.row.content, entry.row.attachment_type),
        timeLabel: formatRelativeTime(entry.row.created_at),
        unread: entry.unread,
        pinned: pins.has(partnerId),
      } satisfies Conversation;
    })
    .filter(
      (conversation): conversation is Conversation => conversation !== null,
    );

  // Закреплённые диалоги всегда сверху. Внутри группы сохраняем порядок
  // последних сообщений, а между закреплёнными — свежесть закрепления.
  return conversations.sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }

    if (a.pinned && b.pinned) {
      const aPinned = pins.get(a.partner.id) ?? "";
      const bPinned = pins.get(b.partner.id) ?? "";

      return bPinned.localeCompare(aPinned);
    }

    return 0;
  });
}

export type ChatMessagesResult =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false };

export type ChatSearchHit = {
  id: string;
  content: string;
  createdAt: string;
  timeLabel: string;
  mine: boolean;
  attachmentType: "image" | "video" | null;
};

/** Экранирует спецсимволы LIKE, чтобы «100%» не превращалось в шаблон. */
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

function threadFilter(userId: string, partnerId: string) {
  return `and(sender_id.eq.${userId},recipient_id.eq.${partnerId}),and(sender_id.eq.${partnerId},recipient_id.eq.${userId})`;
}

/**
 * Дополняет строки сообщений реакциями, закреплениями и цитатами.
 * Общий путь для обычной загрузки окна и для возврата к найденному сообщению.
 */
async function decorateMessageRows(
  supabase: Supabase,
  userId: string,
  rows: MessageRow[],
): Promise<ChatMessage[]> {
  const uniqueRows = Array.from(
    new Map(rows.map((row) => [row.id, row])).values(),
  );

  if (uniqueRows.length === 0) {
    return [];
  }

  const hidden = await loadHiddenIds(supabase, userId);
  const visible = uniqueRows.filter((row) => !hidden.has(row.id));

  // Ответ мог ссылаться на сообщение вне загруженного окна. Достаём такие
  // цели отдельно, чтобы цитата и переход к оригиналу работали всегда.
  const knownIds = new Set(uniqueRows.map((row) => row.id));
  const replyIds = Array.from(
    new Set(
      visible
        .map((row) => row.reply_to_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const missingReplyIds = replyIds.filter((id) => !knownIds.has(id));
  let missingReplies: MessageRow[] = [];

  if (missingReplyIds.length > 0) {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .in("id", missingReplyIds)
      .returns<MessageRow[]>();

    missingReplies = data ?? [];
  }

  const previewRows = new Map(
    [...uniqueRows, ...missingReplies].map((row) => [row.id, row]),
  );
  const extraRows = missingReplies.filter((row) => !hidden.has(row.id));
  const allRows = [...visible, ...extraRows].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  const allIds = allRows.map((row) => row.id);

  const [reactions, pinsResult] = await Promise.all([
    loadReactions(supabase, allIds, userId),
    allIds.length > 0
      ? supabase
          .from("message_pins")
          .select("message_id, created_at")
          .in("message_id", allIds)
      : Promise.resolve({
          data: [] as { message_id: string; created_at: string }[],
        }),
  ]);
  const pins = new Map(
    (pinsResult.data ?? []).map((row) => [row.message_id, row.created_at]),
  );

  return allRows.map((row) => {
    const replyRow = row.reply_to_id
      ? previewRows.get(row.reply_to_id) ?? null
      : null;

    return {
      id: row.id,
      content: row.content,
      timeLabel: formatRelativeTime(row.created_at),
      createdAt: row.created_at,
      senderId: row.sender_id,
      mine: row.sender_id === userId,
      attachmentUrl: row.attachment_url ?? null,
      attachmentType: row.attachment_type ?? null,
      reactions: reactions.get(row.id) ?? [],
      replyTo: replyRow
        ? {
            id: replyRow.id,
            content: messagePreview(
              replyRow.content,
              replyRow.attachment_type,
            ),
            attachmentType: replyRow.attachment_type ?? null,
            mine: replyRow.sender_id === userId,
          }
        : null,
      pinned: pins.has(row.id),
      pinnedAt: pins.get(row.id) ?? null,
    };
  });
}

export async function getChatMessagesResult(
  userId: string,
  partnerId: string,
  limit = 120,
): Promise<ChatMessagesResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .or(threadFilter(userId, partnerId))
    .order("created_at", { ascending: true })
    .limit(limit)
    .returns<MessageRow[]>();

  if (error || !data) {
    return { ok: false };
  }

  return {
    ok: true,
    messages: await decorateMessageRows(supabase, userId, data),
  };
}

/**
 * Сообщения вокруг найденного: нужны, когда поиск нашёл строку за пределами
 * загруженного окна, а перейти к ней всё равно надо.
 */
export async function getChatMessagesAround(
  userId: string,
  partnerId: string,
  messageId: string,
  radius = 20,
): Promise<ChatMessage[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data: target } = await supabase
    .from("messages")
    .select("id, created_at")
    .eq("id", messageId)
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .maybeSingle();

  if (!target) {
    return [];
  }

  const [older, newer] = await Promise.all([
    supabase
      .from("messages")
      .select("*")
      .or(threadFilter(userId, partnerId))
      .lte("created_at", target.created_at)
      .order("created_at", { ascending: false })
      .limit(radius + 1)
      .returns<MessageRow[]>(),
    supabase
      .from("messages")
      .select("*")
      .or(threadFilter(userId, partnerId))
      .gte("created_at", target.created_at)
      .order("created_at", { ascending: true })
      .limit(radius + 1)
      .returns<MessageRow[]>(),
  ]);

  return decorateMessageRows(supabase, userId, [
    ...(older.data ?? []),
    ...(newer.data ?? []),
  ]);
}

/** Поиск по тексту внутри диалога. Скрытые «у себя» сообщения не находим. */
export async function searchChatMessages(
  userId: string,
  partnerId: string,
  rawQuery: string,
  limit = 40,
): Promise<ChatSearchHit[]> {
  const query = rawQuery.trim();

  if (!isSupabaseConfigured() || query.length < 2) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select("id, sender_id, content, created_at, attachment_type")
    .or(threadFilter(userId, partnerId))
    .ilike("content", `%${escapeLike(query)}%`)
    .order("created_at", { ascending: false })
    .limit(limit * 2)
    .returns<
      Pick<
        MessageRow,
        "id" | "sender_id" | "content" | "created_at" | "attachment_type"
      >[]
    >();

  if (error || !data) {
    return [];
  }

  const hidden = await loadHiddenIds(supabase, userId);

  return data
    .filter((row) => !hidden.has(row.id))
    .slice(0, limit)
    .map((row) => ({
      id: row.id,
      content: row.content,
      createdAt: row.created_at,
      timeLabel: formatRelativeTime(row.created_at),
      mine: row.sender_id === userId,
      attachmentType: row.attachment_type ?? null,
    }));
}

export async function getChatMessages(
  userId: string,
  partnerId: string,
  limit = 120,
): Promise<ChatMessage[]> {
  const result = await getChatMessagesResult(userId, partnerId, limit);

  return result.ok ? result.messages : [];
}

export async function getUnreadMessageCount(userId: string): Promise<number> {
  if (!isSupabaseConfigured()) {
    return 0;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("unread_message_count");

  if (!error && typeof data === "number") {
    return data;
  }

  const { count } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .is("read_at", null);

  return count ?? 0;
}

export async function getChatPartnerByUsername(
  rawUsername: string,
): Promise<ChatPartner | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const username = rawUsername.trim().replace(/^@+/, "").toLowerCase();
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, is_admin")
    .eq("username", username)
    .maybeSingle();

  return data ? toPartner(data) : null;
}

/** Закреплён ли диалог у текущего пользователя. */
export async function isConversationPinned(
  userId: string,
  partnerId: string,
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return false;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("conversation_pins")
    .select("partner_id")
    .eq("user_id", userId)
    .eq("partner_id", partnerId)
    .maybeSingle();

  return Boolean(data);
}
