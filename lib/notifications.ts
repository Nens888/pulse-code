import { cache } from "react";
import { getUnreadMessageCount } from "@/lib/chats";
import { formatRelativeTime } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type NotificationType = "like" | "comment" | "repost" | "follow" | "message";

export type NotificationItem = {
  id: string;
  type: NotificationType;
  timeLabel: string;
  read: boolean;
  preview: string | null;
  href: string;
  actor: {
    username: string;
    displayName: string;
    avatarUrl: string | null;
    isAdmin: boolean;
  };
};

type NotificationRow = {
  id: string;
  type: NotificationType;
  preview: string | null;
  post_id: string | null;
  read_at: string | null;
  created_at: string;
  actor:
    | {
        username: string;
        display_name: string | null;
        avatar_url: string | null;
        is_admin: boolean | null;
      }
    | {
        username: string;
        display_name: string | null;
        avatar_url: string | null;
        is_admin: boolean | null;
      }[]
    | null;
};

function first<T>(value: T | T[] | null): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function hrefFor(type: NotificationType, postId: string | null, username: string) {
  if (type === "follow") {
    return `/u/${username}`;
  }

  if (type === "message") {
    return `/chats/${username}`;
  }

  return postId ? `/post/${postId}` : `/u/${username}`;
}

export async function getNotifications(
  userId: string,
  limit = 50,
): Promise<NotificationItem[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select(
      `id, type, preview, post_id, read_at, created_at,
       actor:profiles!notifications_actor_id_fkey(username, display_name, avatar_url, is_admin)`,
    )
    .eq("user_id", userId)
    .neq("type", "message")
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<NotificationRow[]>();

  if (error || !data) {
    return [];
  }

  return data
    .map((row) => {
      const actor = first(row.actor);

      if (!actor) {
        return null;
      }

      return {
        id: row.id,
        type: row.type,
        timeLabel: formatRelativeTime(row.created_at),
        read: Boolean(row.read_at),
        preview: row.preview,
        href: hrefFor(row.type, row.post_id, actor.username),
        actor: {
          username: actor.username,
          displayName: actor.display_name?.trim() || actor.username,
          avatarUrl: actor.avatar_url,
          isAdmin: Boolean(actor.is_admin),
        },
      } satisfies NotificationItem;
    })
    .filter((item): item is NotificationItem => item !== null);
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  if (!isSupabaseConfigured()) {
    return 0;
  }

  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .neq("type", "message")
    .is("read_at", null);

  return count ?? 0;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    return;
  }

  try {
    const supabase = await createClient();

    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", userId)
      .neq("type", "message")
      .is("read_at", null);
  } catch {
    // Reading notifications is non-critical: a missing migration must not break the page.
  }
}

export type BadgeCounts = {
  notifications: number;
  messages: number;
};

export const getBadgeCounts = cache(
  async (userId: string | null): Promise<BadgeCounts> => {
    if (!userId || !isSupabaseConfigured()) {
      return { notifications: 0, messages: 0 };
    }

    const [notifications, messages] = await Promise.all([
      getUnreadNotificationCount(userId),
      getUnreadMessageCount(userId),
    ]);

    return { notifications, messages };
  },
);

export async function notify(input: {
  userId: string;
  actorId: string;
  type: NotificationType;
  postId?: string | null;
  preview?: string | null;
}): Promise<void> {
  if (input.userId === input.actorId || !isSupabaseConfigured()) {
    return;
  }

  try {
    const supabase = await createClient();

    await supabase.from("notifications").insert({
      user_id: input.userId,
      actor_id: input.actorId,
      type: input.type,
      post_id: input.postId ?? null,
      preview: input.preview?.slice(0, 140) ?? null,
    });
  } catch {
    // Notifications are non-critical: a missing migration must not break likes.
  }
}

export async function removeNotification(input: {
  userId: string;
  actorId: string;
  type: NotificationType;
  postId?: string | null;
}): Promise<void> {
  if (!isSupabaseConfigured()) {
    return;
  }

  try {
    const supabase = await createClient();
    let query = supabase
      .from("notifications")
      .delete()
      .eq("user_id", input.userId)
      .eq("actor_id", input.actorId)
      .eq("type", input.type);

    if (input.postId) {
      query = query.eq("post_id", input.postId);
    }

    await query;
  } catch {
    // Ignore.
  }
}
