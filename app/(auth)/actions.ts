"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth-routes";
import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  error?: string;
  message?: string;
  code?: "email-taken";
};

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function translateError(message: string) {
  const known: Record<string, string> = {
    "Invalid login credentials": "Неверный email или пароль.",
    "Email not confirmed": "Подтвердите email — мы отправили вам письмо.",
    "User already registered": "Пользователь с таким email уже зарегистрирован.",
    "Password should be at least 6 characters":
      "Пароль должен содержать минимум 6 символов.",
    "Signup requires a valid password": "Введите корректный пароль.",
    "Unable to validate email address: invalid format": "Некорректный email.",
    "Email rate limit exceeded": "Слишком много попыток. Попробуйте позже.",
  };

  if (message.startsWith("For security purposes, you can only request this after")) {
    return "Слишком много попыток. Подождите немного и попробуйте снова.";
  }

  return (
    known[message] ??
    "Не удалось выполнить действие. Проверьте данные и попробуйте ещё раз."
  );
}

async function getOrigin() {
  const headerList = await headers();
  const origin = headerList.get("origin");

  if (origin) {
    return origin;
  }

  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const protocol = headerList.get("x-forwarded-proto") ?? "http";

  if (host) {
    return `${protocol}://${host}`;
  }

  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function login(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? "/"));

  if (!EMAIL_PATTERN.test(email) || !password) {
    return { error: "Введите корректный email и пароль." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: translateError(error.message) };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function signup(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const username = String(formData.get("username") ?? "")
    .trim()
    .toLowerCase();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const add = String(formData.get("add") ?? "") === "1";

  if (!USERNAME_PATTERN.test(username)) {
    return {
      error:
        "Username: от 3 до 30 символов, только латинские буквы, цифры и подчёркивание.",
    };
  }

  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Введите корректный email." };
  }

  if (password.length < 6) {
    return { error: "Пароль должен содержать минимум 6 символов." };
  }

  if (password.length > 72) {
    return { error: "Пароль должен содержать не больше 72 символов." };
  }

  const supabase = await createClient();

  // Helps to show a friendly message instead of a database trigger error.
  // If the profiles table is not created yet, the check is skipped.
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (existingProfile) {
    return { error: "Этот username уже занят. Выберите другой." };
  }

  const origin = await getOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username, display_name: username },
      emailRedirectTo: `${origin}/auth/callback?next=/`,
    },
  });

  if (error) {
    const emailTaken = /already registered|already been registered/i.test(
      error.message,
    );

    return {
      error: translateError(error.message),
      ...(emailTaken ? { code: "email-taken" as const } : {}),
    };
  }

  // Supabase returns an obfuscated user with an empty identities array when
  // the email is already taken. No second account is created in that case.
  const isExistingAccount =
    data.user !== null &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0;

  if (isExistingAccount) {
    return {
      code: "email-taken",
      error:
        "Эта почта уже зарегистрирована. Войдите в существующий аккаунт или используйте другой email.",
    };
  }

  if (!data.session) {
    redirect(
      add
        ? "/login?message=check-email&add=1"
        : "/login?message=check-email",
    );
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  redirect("/login");
}
