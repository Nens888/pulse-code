"use client";

import { useRef, useState, useTransition } from "react";
import { toggleRepost } from "@/app/actions/posts";
import { RepostIcon } from "./icons";

export function RepostButton({
  postId,
  reposted,
  count,
  onToggled,
}: {
  postId: string;
  reposted: boolean;
  count: number;
  onToggled?: (reposted: boolean) => void;
}) {
  const [state, setState] = useState({
    reposted,
    count: Math.max(0, count),
  });
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const [, startTransition] = useTransition();

  function handleClick() {
    if (pendingRef.current) {
      return;
    }

    const nextReposted = !state.reposted;
    const previous = state;

    pendingRef.current = true;
    setError(null);
    setState({
      reposted: nextReposted,
      count: Math.max(0, state.count + (nextReposted ? 1 : -1)),
    });

    startTransition(async () => {
      const formData = new FormData();
      formData.set("postId", postId);

      const result = await toggleRepost(formData);

      if (result.error) {
        setState(previous);
        setError(result.error);
      } else {
        onToggled?.(Boolean(result.reposted));
      }

      pendingRef.current = false;
    });
  }

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={state.reposted}
        aria-label={state.reposted ? "Убрать репост" : "Сделать репост"}
        title={state.reposted ? "Убрать репост" : "Сделать репост"}
        className={`flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums transition-all active:scale-90 ${
          state.reposted
            ? "text-[#7fd6a4] hover:bg-[#7fd6a4]/10"
            : "text-muted hover:bg-white/[0.05] hover:text-[#9be8bd]"
        }`}
      >
        <RepostIcon size={19} />
        <span>{state.count}</span>
      </button>
      {error ? (
        <span
          role="alert"
          className="absolute -top-7 left-0 whitespace-nowrap rounded-md bg-[var(--color-elevated)] px-2 py-1 text-[10.5px] text-[var(--color-soft)]"
        >
          {error}
        </span>
      ) : null}
    </span>
  );
}
