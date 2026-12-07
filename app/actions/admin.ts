"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type MaintenanceActionResult = {
  ok?: true;
  active?: boolean;
  error?: string;
};

/**
 * Turns the global maintenance screen on or off. The check happens on the
 * server: hiding the admin tab is only a convenience, not the security border.
 */
export async function setMaintenanceMode(
  active: boolean,
): Promise<MaintenanceActionResult> {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Войдите в аккаунт." };
  }

  if (!user.isAdmin) {
    return { error: "Включать технические работы может только администратор." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_settings")
    .update({
      maintenance_mode: active,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    })
    .eq("id", true)
    .select("maintenance_mode")
    .maybeSingle();

  if (error) {
    return {
      error:
        "Не удалось сохранить режим. Примените миграцию 20261029000000_maintenance_mode.sql в Supabase.",
    };
  }

  if (!data) {
    return {
      error:
        "Настройка не найдена. Примените миграцию 20261029000000_maintenance_mode.sql в Supabase.",
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/maintenance");

  return { ok: true, active: data.maintenance_mode };
}

/** Удаляет пост из панели жалоб. Проверка прав — на сервере. */
export async function adminDeletePost(
  postId: string,
): Promise<{ ok?: true; error?: string }> {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "Войдите в аккаунт." };
  }

  if (!user.isAdmin) {
    return { error: "Удалять посты может только администратор." };
  }

  if (!postId) {
    return { error: "Пост не найден." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("posts").delete().eq("id", postId);

  if (error) {
    return {
      error:
        "Не удалось удалить пост. Примените миграцию 20261029010000_pins_replies_reports.sql.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/profile");

  return { ok: true };
}
