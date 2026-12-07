"use client";

import { useRef, useState, useTransition } from "react";
import { toggleLike } from "@/app/actions/posts";
import { HeartIcon } from "./icons";

export function LikeButton({
  postId,
  liked,
  count,
}: {
  postId: string;
  liked: boolean;
  count: number;
}) {
  const [state, setState] = useState({
    liked,
    count: Math.max(0, count),
  });
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const [, startTransition] = useTransition();

  function handleClick() {
    if (pendingRef.current) {
      return;
    }

    const nextLiked = !state.liked;
    const previous = state;

    pendingRef.current = true;
    setError(null);
    setState({
      liked: nextLiked,
      count: Math.max(0, state.count + (nextLiked ? 1 : -1)),
    });

    startTransition(async () => {
      const formData = new FormData();
      formData.set("postId", postId);

      const result = await toggleLike(formData);

      if (result.error) {
        setState(previous);
        setError(result.error);
      }

      pendingRef.current = false;
    });
  }

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={state.liked}
        aria-label={state.liked ? "Убрать лайк" : "Нравится"}
        title={state.liked ? "Убрать лайк" : "Нравится"}
        className={`flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums transition-all active:scale-90 ${
          state.liked
            ? "text-[#ff7d9c] hover:bg-[#ff7d9c]/10"
            : "text-muted hover:bg-white/[0.05] hover:text-[#ff9db4]"
        }`}
      >
        <HeartIcon
          size={19}
          className={state.liked ? "fill-current animate-[heart-pop_320ms_ease]" : undefined}
        />
        <span>{state.count}</span>
      </button>
      {error ? (
        <span
          role="alert"
          className="absolute -top-7 left-0 whitespace-nowrap rounded-md bg-[var(--color-elevated)] px-2 py-1 text-[10.5px] text-[#f4b7c1]"
        >
          {error}
        </span>
      ) : null}
    </span>
  );
}
