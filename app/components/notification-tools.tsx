"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  clearNotifications,
  markAllNotificationsRead,
} from "@/app/actions/social";
import { CheckIcon, TrashIcon } from "./icons";

export function NotificationTools({
  unreadCount,
  total,
}: {
  unreadCount: number;
  total: number;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function markAll() {
    startTransition(async () => {
      await markAllNotificationsRead();
      router.refresh();
    });
  }

  function clearAll() {
    if (!window.confirm("Удалить все уведомления?")) {
      return;
    }

    startTransition(async () => {
      await clearNotifications();
      router.refresh();
    });
  }

  if (total === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={markAll}
        disabled={pending || unreadCount === 0}
        className="flex h-8 items-center gap-1.5 rounded-full border border-line/70 bg-card/70 px-3 text-[11.5px] font-medium text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
      >
        <CheckIcon size={13} />
        Прочитать все
      </button>
      <button
        type="button"
        onClick={clearAll}
        disabled={pending}
        className="flex h-8 items-center gap-1.5 rounded-full border border-line/70 bg-card/70 px-3 text-[11.5px] font-medium text-[#c9a7b4] transition-colors hover:border-[#7d3548] hover:text-[#f4a6b5] disabled:opacity-45"
      >
        <TrashIcon size={13} />
        Очистить
      </button>
    </div>
  );
}
