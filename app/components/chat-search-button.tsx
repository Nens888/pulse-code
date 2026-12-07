"use client";

import { SearchIcon } from "./icons";

/**
 * Кнопка поиска в шапке диалога. Состояние поиска живёт в `ChatThread`,
 * поэтому кнопка просто шлёт событие — так шапка остаётся серверной.
 */
export function ChatSearchButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("pulse:chat-search"))}
      aria-label="Поиск в диалоге"
      title="Поиск в диалоге (Ctrl + F)"
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line/70 bg-card/70 text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
    >
      <SearchIcon size={16} />
    </button>
  );
}
