"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronRightIcon } from "./icons";

/**
 * Сворачиваемый блок настроек: заголовок с подсказкой и стрелкой, содержимое
 * монтируется только когда блок открыт. Если на блок перешли по якорю
 * (например, из навигации настроек), он раскрывается сам.
 */
export function CollapsiblePanel({
  title,
  hint,
  anchorId,
  children,
  defaultOpen = false,
}: {
  title: string;
  hint?: string;
  anchorId?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  useEffect(() => {
    if (!anchorId) {
      return;
    }

    const target = `#${anchorId}`;

    function reveal() {
      if (window.location.hash === target) {
        setOpen(true);
      }
    }

    // Отложенный вызов: состояние не меняется прямо во время эффекта.
    const timer = window.setTimeout(reveal, 0);
    window.addEventListener("hashchange", reveal);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", reveal);
    };
  }, [anchorId]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={contentId}
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
            {title}
          </span>
          {hint ? (
            <span className="mt-0.5 block text-[11.5px] leading-5 text-muted">
              {hint}
            </span>
          ) : null}
        </span>

        <span
          aria-hidden="true"
          className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-colors ${
            open
              ? "border-accent/50 bg-accent/10 text-accent"
              : "border-line/70 text-[var(--color-soft)]"
          }`}
        >
          <ChevronRightIcon
            size={14}
            strokeWidth={2}
            className={`transition-transform duration-200 ${
              open ? "rotate-90" : ""
            }`}
          />
        </span>
      </button>

      <div
        id={contentId}
        hidden={!open}
        className="mt-3.5 border-t border-line/60 pt-3.5"
      >
        {children}
      </div>
    </div>
  );
}
