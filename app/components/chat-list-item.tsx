"use client";

import Link from "next/link";
import type { Conversation } from "@/lib/chats";
import { Avatar } from "./avatar";
import { DialogMenu } from "./dialog-menu";
import { PinIcon } from "./icons";
import { VerifiedBadge } from "./verified-badge";

export function ChatListItem({
  conversation,
  showBorder,
}: {
  conversation: Conversation;
  showBorder: boolean;
}) {
  const { partner, lastMessage, timeLabel, unread, pinned } = conversation;

  return (
    <div
      className={`flex items-center gap-1 pr-2 transition-colors hover:bg-white/[0.035] ${
        showBorder ? "border-t border-line/50" : ""
      }`}
    >
      <Link
        href={`/chats/${partner.username}`}
        className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-3.5"
      >
        <Avatar
          src={partner.avatarUrl}
          alt={partner.displayName}
          name={partner.displayName}
          size={46}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-[14px] font-semibold text-ink">
                {partner.displayName}
              </span>
              {partner.isAdmin ? <VerifiedBadge size={13} /> : null}
            </span>
            <span className="shrink-0 text-[10.5px] text-faint">
              {pinned ? (
                <PinIcon size={11} className="mr-1 inline text-accent" />
              ) : null}
              {timeLabel}
            </span>
          </div>
          <p
            className={`mt-0.5 truncate text-[12.5px] ${
              unread > 0
                ? "font-medium text-[var(--color-soft)]"
                : "text-muted"
            }`}
          >
            {lastMessage}
          </p>
        </div>
        {unread > 0 ? (
          <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1 text-[10.5px] font-bold text-[var(--color-accent-ink)]">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </Link>

      <DialogMenu
        partnerId={partner.id}
        pinned={pinned}
        className="shrink-0"
      />
    </div>
  );
}
