"use client";

import Link from "next/link";
import { useState } from "react";
import { markNotificationRead } from "@/app/actions/social";
import type { NotificationItem } from "@/lib/notifications";
import { Avatar } from "./avatar";
import {
  BellIcon,
  ChatIcon,
  CommentIcon,
  HeartIcon,
  RepostIcon,
  UserPlusIcon,
} from "./icons";
import { VerifiedBadge } from "./verified-badge";

const LABELS: Record<NotificationItem["type"], string> = {
  like: "оценил(а) ваш пост",
  comment: "оставил(а) комментарий",
  repost: "сделал(а) репост",
  follow: "подписался(-ась) на вас",
  message: "написал(а) вам сообщение",
};

function TypeIcon({ type }: { type: NotificationItem["type"] }) {
  if (type === "like") {
    return <HeartIcon size={12} className="fill-current" />;
  }

  if (type === "comment") {
    return <CommentIcon size={12} />;
  }

  if (type === "repost") {
    return <RepostIcon size={12} />;
  }

  if (type === "follow") {
    return <UserPlusIcon size={12} />;
  }

  if (type === "message") {
    return <ChatIcon size={12} />;
  }

  return <BellIcon size={12} />;
}

function typeColor(type: NotificationItem["type"]) {
  if (type === "like") {
    return "bg-[#ff7d9c] text-[var(--color-accent-ink)]";
  }

  if (type === "repost") {
    return "bg-[#7fd6a4] text-[var(--color-accent-ink)]";
  }

  if (type === "comment") {
    return "bg-[#8fb8ff] text-[var(--color-accent-ink)]";
  }

  if (type === "follow") {
    return "bg-violet text-[var(--color-accent-ink)]";
  }

  return "bg-accent text-[var(--color-accent-ink)]";
}

export function NotificationRow({ item }: { item: NotificationItem }) {
  const [read, setRead] = useState(item.read);

  return (
    <Link
      href={item.href}
      onClick={() => {
        if (!read) {
          setRead(true);
          void markNotificationRead(item.id);
        }
      }}
      className={`flex items-start gap-3 px-3.5 py-3.5 transition-colors hover:bg-white/[0.035] ${
        read ? "" : "bg-accent/[0.045]"
      }`}
    >
      <span className="relative shrink-0">
        <Avatar
          src={item.actor.avatarUrl}
          alt={item.actor.displayName}
          name={item.actor.displayName}
          size={42}
        />
        <span
          className={`absolute -bottom-1 -right-1 grid h-[20px] w-[20px] place-items-center rounded-full border-2 border-card ${typeColor(
            item.type,
          )}`}
        >
          <TypeIcon type={item.type} />
        </span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[13px] leading-5 text-[var(--color-soft)]">
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            {item.actor.displayName}
            {item.actor.isAdmin ? <VerifiedBadge size={13} /> : null}
          </span>{" "}
          {LABELS[item.type]}
        </span>
        {item.preview ? (
          <span className="mt-0.5 line-clamp-2 block text-[12px] leading-5 text-muted">
            «{item.preview}»
          </span>
        ) : null}
        <span className="mt-1 block text-[10.5px] text-faint">
          @{item.actor.username} · {item.timeLabel}
        </span>
      </span>

      {!read ? (
        <span
          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent shadow-[0_0_10px_var(--accent-glow)]"
          aria-label="Непрочитанное"
        />
      ) : null}
    </Link>
  );
}
