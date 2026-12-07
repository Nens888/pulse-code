"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { notify, removeNotification } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";

export type FollowState = {
  following?: boolean;
  error?: string;
};

export async function toggleFollow(
  state: FollowState,
  formData: FormData,
): Promise<FollowState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const targetId = String(formData.get("userId") ?? "");

  if (!targetId || targetId === user.id) {
    return { error: "Нельзя подписаться на себя." };
  }

  const supabase = await createClient();
  const { data: existing, error: lookupError } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", user.id)
    .eq("following_id", targetId)
    .maybeSingle();

  if (lookupError) {
    return { error: "Не удалось изменить подписку." };
  }

  if (existing) {
    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", user.id)
      .eq("following_id", targetId);

    if (error) {
      return { error: "Не удалось отписаться." };
    }

    await removeNotification({
      userId: targetId,
      actorId: user.id,
      type: "follow",
    });

    return { following: false };
  }

  const { error } = await supabase.from("follows").insert({
    follower_id: user.id,
    following_id: targetId,
  });

  if (error) {
    return { error: "Не удалось подписаться." };
  }

  await notify({
    userId: targetId,
    actorId: user.id,
    type: "follow",
  });

  return { following: true };
}

export async function markAllNotificationsRead(): Promise<void> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .neq("type", "message")
    .is("read_at", null);

  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function markNotificationRead(id: string): Promise<void> {
  const user = await getCurrentUser();

  if (!user || !id) {
    return;
  }

  const supabase = await createClient();

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .is("read_at", null);

  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function clearNotifications(): Promise<void> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();

  await supabase.from("notifications").delete().eq("user_id", user.id);

  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}
