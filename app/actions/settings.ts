"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PasswordState = {
  error?: string;
  ok?: boolean;
};

export async function changePassword(
  _state: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const repeatPassword = String(formData.get("repeatPassword") ?? "");

  if (!currentPassword || !newPassword) {
    return { error: "Заполните все поля." };
  }

  if (newPassword.length < 8) {
    return { error: "Новый пароль должен содержать минимум 8 символов." };
  }

  if (newPassword !== repeatPassword) {
    return { error: "Новые пароли не совпадают." };
  }

  if (!user.email) {
    return { error: "У аккаунта нет email, смена пароля недоступна." };
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (signInError) {
    return { error: "Текущий пароль указан неверно." };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });

  if (error) {
    return { error: "Не удалось обновить пароль. Попробуйте ещё раз." };
  }

  return { ok: true };
}
