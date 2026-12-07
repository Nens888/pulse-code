"use client";

import { useState } from "react";
import { CheckIcon, ShareIcon } from "./icons";

export function ShareButton({ postId }: { postId: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    const url = `${window.location.origin}/post/${postId}`;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Pulse",
          text: "Посмотрите этот пост в Pulse",
          url,
        });
        return;
      } catch (shareError) {
        if (shareError instanceof Error && shareError.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("Не удалось скопировать");
    }
  }

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={handleClick}
        aria-label="Поделиться постом"
        title={copied ? "Ссылка скопирована" : "Поделиться"}
        className={`ml-auto grid h-9 w-9 place-items-center rounded-full transition-all active:scale-90 ${
          copied
            ? "text-[#7fd6a4]"
            : "text-muted hover:bg-white/[0.05] hover:text-ink"
        }`}
      >
        {copied ? <CheckIcon size={18} /> : <ShareIcon size={18} />}
      </button>
      {copied || error ? (
        <span
          role="status"
          className="absolute -top-8 right-0 whitespace-nowrap rounded-md bg-[var(--color-elevated)] px-2 py-1 text-[10.5px] text-[var(--color-soft)] shadow-lg"
        >
          {copied ? "Ссылка скопирована" : error}
        </span>
      ) : null}
    </span>
  );
}
