"use client";

import { useState, useTransition } from "react";
import { toggleFollow } from "@/app/actions/social";
import { UserCheckIcon, UserPlusIcon } from "./icons";

export function FollowButton({
  userId,
  initialFollowing,
  size = "md",
}: {
  userId: string;
  initialFollowing: boolean;
  size?: "sm" | "md";
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    const next = !following;

    setFollowing(next);
    setError(null);

    startTransition(async () => {
      const formData = new FormData();
      formData.set("userId", userId);

      const result = await toggleFollow({}, formData);

      if (result.error) {
        setFollowing(!next);
        setError(result.error);
        return;
      }

      if (typeof result.following === "boolean") {
        setFollowing(result.following);
      }
    });
  }

  const compact = size === "sm";

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={following}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-all disabled:opacity-70 ${
          compact ? "h-8 px-3 text-[12px]" : "h-9 px-4 text-[13px]"
        } ${
          following
            ? "border border-line bg-white/[0.03] text-[var(--color-soft)] hover:border-[#6d4b57] hover:text-[#f4a6b5]"
            : "bg-accent text-[var(--color-accent-ink)] hover:bg-accent-soft"
        }`}
      >
        {following ? (
          <UserCheckIcon size={compact ? 14 : 15} />
        ) : (
          <UserPlusIcon size={compact ? 14 : 15} />
        )}
        {following ? "Вы подписаны" : "Подписаться"}
      </button>
      {error ? (
        <span className="text-[10.5px] leading-4 text-[#f2a7b4]">{error}</span>
      ) : null}
    </span>
  );
}
