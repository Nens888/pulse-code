"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteConversation,
  hideConversation,
  toggleConversationPin,
} from "@/app/actions/chats";
import { ChatBackgroundDialog } from "./chat-background-dialog";
import { MoreIcon, PinIcon } from "./icons";
import { Portal } from "./portal";

const MENU_WIDTH = 240;
const MENU_HEIGHT = 270;

/** Меню диалога: закрепление и удаление переписки. */
export function DialogMenu({
  partnerId,
  pinned = false,
  redirectTo,
  className = "",
}: {
  partnerId: string;
  pinned?: boolean;
  redirectTo?: string;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        !rootRef.current?.contains(event.target as Node) &&
        !menuRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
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

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const left = Math.min(
      Math.max(8, rect.right - MENU_WIDTH),
      window.innerWidth - MENU_WIDTH - 8,
    );
    const top =
      rect.bottom + 6 + MENU_HEIGHT > window.innerHeight - 8
        ? Math.max(8, rect.top - MENU_HEIGHT - 6)
        : rect.bottom + 6;

    setPosition({ top, left });
    setError(null);
    setOpen((value) => !value);
  }

  function togglePin() {
    setError(null);

    startTransition(async () => {
      const result = await toggleConversationPin(partnerId, !pinned);

      if ("error" in result) {
        setError(result.error);
        return;
      }

      setOpen(false);
      router.refresh();
    });
  }

  function run(mode: "hide" | "delete") {
    const confirmed = window.confirm(
      mode === "hide"
        ? "Удалить диалог у себя? История исчезнет только у вас."
        : "Удалить диалог у всех? Сообщения исчезнут у вас и у собеседника без возможности восстановления.",
    );

    if (!confirmed) {
      return;
    }

    setError(null);

    startTransition(async () => {
      const result =
        mode === "hide"
          ? await hideConversation(partnerId)
          : await deleteConversation(partnerId);

      if ("error" in result) {
        setError(result.error);
        return;
      }

      setOpen(false);
      window.dispatchEvent(new Event("pulse:badges"));

      if (redirectTo) {
        router.replace(redirectTo);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Действия с диалогом"
        title="Действия с диалогом"
        className="grid h-9 w-9 place-items-center rounded-full text-[var(--color-muted)] transition-colors hover:bg-white/[0.06] hover:text-ink"
      >
        <MoreIcon size={18} />
      </button>

      {open && position ? (
        <Portal>
          <div
            ref={menuRef}
            role="menu"
            aria-label="Действия с диалогом"
            style={{ top: position.top, left: position.left }}
            className="fixed z-[80] w-[240px] rounded-2xl border border-line bg-panel p-1.5 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.85)]"
          >
            <button
              type="button"
              role="menuitem"
              disabled={pending}
              onClick={togglePin}
              className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:bg-white/[0.06] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PinIcon size={15} className="mt-0.5 shrink-0" />
              <span className="flex min-w-0 flex-col">
                {pinned ? "Открепить диалог" : "Закрепить диалог"}
                <span className="mt-0.5 text-[10.5px] font-normal text-faint">
                  {pinned
                    ? "Вернуть в общий список"
                    : "Всегда сверху в списке чатов"}
                </span>
              </span>
            </button>

            <div className="my-1 h-px bg-line/60" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setBackgroundOpen(true);
              }}
              className="flex w-full flex-col items-start rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:bg-white/[0.06] hover:text-ink"
            >
              Фон чата
              <span className="mt-0.5 text-[10.5px] font-normal text-faint">
                Картинка для всех диалогов
              </span>
            </button>

            <div className="my-1 h-px bg-line/60" />

            <button
              type="button"
              role="menuitem"
              disabled={pending}
              onClick={() => run("hide")}
              className="flex w-full flex-col items-start rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:bg-white/[0.06] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              Удалить у себя
              <span className="mt-0.5 text-[10.5px] font-normal text-faint">
                История исчезнет только у вас
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={pending}
              onClick={() => run("delete")}
              className="flex w-full flex-col items-start rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[#f0a9b5] transition-colors hover:bg-[#8d2940]/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Удалить у всех
              <span className="mt-0.5 text-[10.5px] font-normal text-faint">
                Сообщения исчезнут у собеседника
              </span>
            </button>

            {error ? (
              <p
                role="alert"
                className="px-3 pb-1 pt-1.5 text-[11px] text-[#f0a9b5]"
              >
                {error}
              </p>
            ) : null}
          </div>
        </Portal>
      ) : null}

      <ChatBackgroundDialog
        open={backgroundOpen}
        onClose={() => setBackgroundOpen(false)}
      />
    </div>
  );
}
