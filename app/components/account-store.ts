"use client";

import type { SessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

/**
 * Быстрое переключение между аккаунтами. Активная сессия живёт в cookie
 * Supabase, а остальные — только в этом браузере: храним id, профиль и пару
 * токенов, чтобы восстановить сессию через setSession.
 */

export const MAX_ACCOUNTS = 3;

const STORAGE_KEY = "pulse-accounts";

export type StoredAccount = {
  id: string;
  email: string | null;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  accessToken: string;
  refreshToken: string;
  savedAt: string;
};

function isStoredAccount(value: unknown): value is StoredAccount {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.username === "string" &&
    typeof item.displayName === "string" &&
    typeof item.accessToken === "string" &&
    typeof item.refreshToken === "string"
  );
}

export function loadAccounts(): StoredAccount[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    const unique: StoredAccount[] = [];

    for (const item of parsed) {
      if (
        isStoredAccount(item) &&
        !unique.some((account) => account.id === item.id)
      ) {
        unique.push(item);
      }
    }

    return unique.slice(0, MAX_ACCOUNTS);
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: StoredAccount[]): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(accounts.slice(0, MAX_ACCOUNTS)),
    );
  } catch {
    // В приватном режиме хранилище может быть недоступно.
  }
}

function profileOf(user: SessionUser) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  };
}

function updateTokens(
  accounts: StoredAccount[],
  id: string,
  accessToken: string,
  refreshToken: string,
) {
  return accounts.map((account) =>
    account.id === id ? { ...account, accessToken, refreshToken } : account,
  );
}

/**
 * Сохраняет активную сессию и её профиль. Вызывается при открытии
 * переключателя и перед добавлением нового аккаунта.
 */
export async function syncCurrentAccount(
  user: SessionUser,
): Promise<StoredAccount[]> {
  const stored = loadAccounts();

  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    const session = data.session;

    if (!session?.access_token || !session.refresh_token) {
      return stored;
    }

    const existing = stored.find((account) => account.id === user.id);
    const current: StoredAccount = {
      ...profileOf(user),
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
      savedAt: existing?.savedAt ?? new Date().toISOString(),
    };
    const next = [
      current,
      ...stored.filter((account) => account.id !== user.id),
    ].slice(0, MAX_ACCOUNTS);

    saveAccounts(next);

    return next;
  } catch {
    return stored;
  }
}

/** Возвращает сообщение об ошибке или null, если переключение удалось. */
export async function switchToAccount(
  account: StoredAccount,
): Promise<string | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.auth.setSession({
      access_token: account.accessToken,
      refresh_token: account.refreshToken,
    });

    if (error || !data.session) {
      if (error?.status === 400) {
        saveAccounts(
          loadAccounts().filter((item) => item.id !== account.id),
        );

        return "Сессия этого аккаунта истекла. Добавьте его заново.";
      }

      return "Не удалось переключиться. Проверьте соединение и попробуйте ещё раз.";
    }

    saveAccounts(
      updateTokens(
        loadAccounts(),
        account.id,
        data.session.access_token,
        data.session.refresh_token,
      ),
    );

    return null;
  } catch {
    return "Не удалось переключиться. Проверьте соединение и попробуйте ещё раз.";
  }
}

/**
 * Выходит из текущего аккаунта. Если остались сохранённые аккаунты,
 * переключается на самый свежий из них, иначе отправляет на вход.
 */
export async function signOutCurrent(userId: string): Promise<void> {
  const supabase = createClient();

  try {
    // Only this browser: other devices keep their sessions alive.
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Даже если запрос не прошёл, локальную сессию всё равно очищаем.
  }

  const remaining = loadAccounts().filter(
    (account) => account.id !== userId,
  );

  saveAccounts(remaining);

  for (const account of remaining) {
    try {
      const { data, error } = await supabase.auth.setSession({
        access_token: account.accessToken,
        refresh_token: account.refreshToken,
      });

      if (!error && data.session) {
        saveAccounts(
          updateTokens(
            loadAccounts(),
            account.id,
            data.session.access_token,
            data.session.refresh_token,
          ),
        );

        // Full reload so server components pick up the restored session cookie.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");

        return;
      }

      if (error?.status === 400) {
        saveAccounts(
          loadAccounts().filter((item) => item.id !== account.id),
        );
      }
    } catch {
      // Пробуем следующий сохранённый аккаунт.
    }
  }

  // No saved account left: a full reload clears any stale client state.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
}
