"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SessionUser } from "@/lib/auth";
import {
  MAX_ACCOUNTS,
  loadAccounts,
  signOutCurrent,
  switchToAccount,
  syncCurrentAccount,
  type StoredAccount,
} from "./account-store";
import { Avatar } from "./avatar";
import {
  CheckIcon,
  CloseIcon,
  LogoutIcon,
  PlusIcon,
  SwitchIcon,
} from "./icons";
import { Portal } from "./portal";

const POPUP_WIDTH = 320;

/** Кнопка «Аккаунты» у профиля и поповер с быстрым переключением. */
export function AccountSwitcher({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ left: number; bottom: number } | null>(
    null,
  );
  const [accounts, setAccounts] = useState<StoredAccount[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    const task = user
      ? syncCurrentAccount(user)
      : Promise.resolve(loadAccounts());

    task.then((list) => {
      if (!cancelled) {
        setAccounts(list);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        popupRef.current?.contains(event.target as Node) ||
        triggerRef.current?.contains(event.target as Node)
      ) {
        return;
      }

      setOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    function handleScroll() {
      setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open]);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }

    const rect = triggerRef.current?.getBoundingClientRect();

    if (!rect) {
      return;
    }

    setAccounts(loadAccounts());

    const left = Math.min(
      Math.max(8, rect.right - POPUP_WIDTH),
      window.innerWidth - POPUP_WIDTH - 8,
    );
    const bottom = Math.max(8, window.innerHeight - rect.top + 8);

    setPosition({ left, bottom });
    setError(null);
    setOpen(true);
  }

  async function select(account: StoredAccount) {
    if (!user) {
      return;
    }

    if (account.id === user.id) {
      setOpen(false);
      return;
    }

    setError(null);
    setPending(account.id);

    const message = await switchToAccount(account);

    if (message) {
      setError(message);
      setAccounts(loadAccounts());
      setPending(null);
      return;
    }

    // Full reload so server components pick up the swapped Supabase cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  async function addAccount() {
    if (!user) {
      return;
    }

    setError(null);
    setPending("add");

    const list = await syncCurrentAccount(user);

    setAccounts(list);

    if (list.length >= MAX_ACCOUNTS) {
      setError(
        `Уже сохранены ${MAX_ACCOUNTS} аккаунта. Выйдите из одного, чтобы добавить новый.`,
      );
      setPending(null);
      return;
    }

    // Full reload so the auth form starts from the freshly switched session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login?add=1");
  }

  async function logout() {
    if (!user) {
      return;
    }

    setError(null);
    setPending("logout");

    await signOutCurrent(user.id);
  }

  if (!user) {
    return (
      <Link
        href="/login"
        aria-label="Войти"
        title="Войти"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-accent"
      >
        <LogoutIcon size={17} />
      </Link>
    );
  }

  const rows: StoredAccount[] = accounts.some(
    (account) => account.id === user.id,
  )
    ? accounts
    : [
        {
          id: user.id,
          email: user.email,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
          accessToken: "",
          refreshToken: "",
          savedAt: "",
        },
        ...accounts,
      ];
  const busy = pending !== null;
  const spinner = (
    <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-line border-t-accent" />
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Аккаунты"
        title="Аккаунты"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-accent"
      >
        <SwitchIcon size={17} />
      </button>

      {open && position ? (
        <Portal>
          <div
            ref={popupRef}
            role="dialog"
            aria-label="Аккаунты"
            style={{
              left: position.left,
              bottom: position.bottom,
              width: POPUP_WIDTH,
            }}
            className="fixed z-[85] max-h-[calc(100vh-24px)] overflow-y-auto rounded-2xl border border-line bg-panel p-2 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center justify-between px-2 pb-1 pt-0.5">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-faint">
                Аккаунты
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Закрыть"
                className="grid h-6 w-6 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-ink"
              >
                <CloseIcon size={13} />
              </button>
            </div>

            {rows.map((account) => {
              const active = account.id === user.id;

              return (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => select(account)}
                  disabled={busy}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors disabled:cursor-wait ${
                    active
                      ? "bg-white/[0.05]"
                      : "hover:bg-white/[0.05] disabled:hover:bg-transparent"
                  }`}
                >
                  <Avatar
                    src={account.avatarUrl}
                    alt={account.displayName}
                    name={account.displayName}
                    size={34}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                      <span className="truncate">{account.displayName}</span>
                      {active ? (
                        <CheckIcon
                          size={13}
                          className="shrink-0 text-accent"
                        />
                      ) : null}
                    </span>
                    <span className="block truncate text-[10.5px] text-faint">
                      @{account.username}
                    </span>
                  </span>
                  {pending === account.id ? spinner : null}
                </button>
              );
            })}

            {rows.length < MAX_ACCOUNTS ? (
              <>
                <div className="my-1.5 h-px bg-line/60" />
                <button
                  type="button"
                  onClick={addAccount}
                  disabled={busy}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/[0.05] disabled:cursor-wait disabled:opacity-60"
                >
                  <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full border border-dashed border-line text-accent">
                    <PlusIcon size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-medium text-soft">
                      Добавить аккаунт
                    </span>
                    <span className="block text-[10.5px] text-faint">
                      Осталось мест: {MAX_ACCOUNTS - rows.length}
                    </span>
                  </span>
                  {pending === "add" ? spinner : null}
                </button>
              </>
            ) : (
              <p className="px-2 py-1.5 text-[10px] leading-4 text-faint">
                Лимит — {MAX_ACCOUNTS} аккаунта одновременно.
              </p>
            )}

            <div className="my-1.5 h-px bg-line/60" />

            <button
              type="button"
              onClick={logout}
              disabled={busy}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-[12px] font-medium text-[#f0a9b5] transition-colors hover:bg-[#8d2940]/25 disabled:cursor-wait disabled:opacity-60"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.03]">
                <LogoutIcon size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">
                  Выйти из @{user.username}
                </span>
                <span className="block text-[10px] font-normal text-faint">
                  Если есть другой аккаунт — переключимся на него
                </span>
              </span>
              {pending === "logout" ? spinner : null}
            </button>

            {error ? (
              <p
                role="alert"
                className="mx-1 mb-1 mt-1 rounded-lg bg-[#241318] px-2.5 py-2 text-[10.5px] leading-4 text-[#f0b7c0]"
              >
                {error}
              </p>
            ) : null}
          </div>
        </Portal>
      ) : null}
    </>
  );
}
