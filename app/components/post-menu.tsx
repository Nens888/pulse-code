"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deletePost, reportPost } from "@/app/actions/posts";
import {
  REPORT_REASONS,
  type ReportReason,
} from "@/lib/report-reasons";
import {
  ArrowLeftIcon,
  CheckIcon,
  FlagIcon,
  LinkIcon,
  MoreIcon,
  TrashIcon,
} from "./icons";

export function PostMenu({
  postId,
  canDelete,
  canReport,
}: {
  postId: string;
  canDelete: boolean;
  canReport: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"menu" | "report">("menu");
  const [reason, setReason] = useState<ReportReason>("spam");
  const [details, setDetails] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointer(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setView("menu");
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setView("menu");
      }
    }

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function toggle() {
    setOpen((value) => {
      if (value) {
        setView("menu");
      }

      return !value;
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/post/${postId}`,
      );
      setNotice("Ссылка скопирована");
      setOpen(false);
      window.setTimeout(() => setNotice(null), 2000);
    } catch {
      setError("Не удалось скопировать");
    }
  }

  function removePost() {
    if (!window.confirm("Удалить пост? Это действие нельзя отменить.")) {
      return;
    }

    setError(null);
    setOpen(false);

    startTransition(async () => {
      const formData = new FormData();
      formData.set("postId", postId);

      const result = await deletePost(formData);

      if (result.error) {
        setError(result.error);
        return;
      }

      setNotice("Пост удалён");
      router.refresh();
    });
  }

  function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await reportPost(postId, reason, details);

      if (result.error) {
        setError(result.error);
        return;
      }

      setOpen(false);
      setView("menu");
      setDetails("");
      setReason("spam");
      setNotice("Жалоба отправлена");
      window.setTimeout(() => setNotice(null), 2600);
    });
  }

  const reportLink = `/login?next=${encodeURIComponent(`/post/${postId}`)}`;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={toggle}
        aria-label="Действия с постом"
        aria-expanded={open}
        className="-mr-1 -mt-1 grid h-8 w-8 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.05] hover:text-accent"
      >
        <MoreIcon size={18} />
      </button>

      {open && view === "menu" ? (
        <div className="absolute right-0 top-8 z-20 w-[212px] rounded-2xl border border-line bg-panel p-1.5 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)]">
          <button
            type="button"
            onClick={copyLink}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] text-[var(--color-soft)] transition-colors hover:bg-white/[0.06]"
          >
            <LinkIcon size={15} /> Скопировать ссылку
          </button>
          <Link
            href={`/post/${postId}`}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] text-[var(--color-soft)] transition-colors hover:bg-white/[0.06]"
          >
            <span className="grid h-[15px] w-[15px] place-items-center text-[11px]">
              ↗
            </span>
            Открыть пост
          </Link>

          {!canDelete ? (
            canReport ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setView("report");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] text-[var(--color-soft)] transition-colors hover:bg-white/[0.06]"
              >
                <FlagIcon size={15} /> Пожаловаться
              </button>
            ) : (
              <Link
                href={reportLink}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] text-[var(--color-soft)] transition-colors hover:bg-white/[0.06]"
              >
                <FlagIcon size={15} /> Пожаловаться
              </Link>
            )
          ) : null}

          {canDelete ? (
            <button
              type="button"
              onClick={removePost}
              disabled={pending}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] text-[#f1a0ae] transition-colors hover:bg-[#ff7d9c]/10 disabled:opacity-60"
            >
              <TrashIcon size={15} /> {pending ? "Удаляем…" : "Удалить пост"}
            </button>
          ) : null}
        </div>
      ) : null}

      {open && view === "report" ? (
        <form
          onSubmit={submitReport}
          className="absolute right-0 top-8 z-30 w-[264px] max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-panel p-2 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)]"
        >
          <div className="flex items-center gap-1.5 px-1 pb-1.5">
            <button
              type="button"
              onClick={() => {
                setView("menu");
                setError(null);
              }}
              aria-label="Назад к меню"
              className="grid h-6 w-6 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-ink"
            >
              <ArrowLeftIcon size={14} />
            </button>
            <span className="text-[12.5px] font-semibold text-ink">
              Пожаловаться
            </span>
          </div>

          <p className="px-1 pb-1.5 text-[10.5px] leading-4 text-faint">
            Выберите причину. Жалоба уйдёт модераторам Pulse.
          </p>

          <div className="flex max-h-[228px] flex-col gap-0.5 overflow-y-auto">
            {REPORT_REASONS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setReason(option.key)}
                aria-pressed={reason === option.key}
                className={`flex w-full flex-col items-start rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                  reason === option.key
                    ? "border-accent/45 bg-accent/10"
                    : "border-transparent hover:bg-white/[0.05]"
                }`}
              >
                <span
                  className={`text-[12px] font-semibold ${
                    reason === option.key
                      ? "text-accent"
                      : "text-[var(--color-soft)]"
                  }`}
                >
                  {option.label}
                </span>
                <span className="mt-0.5 text-[10px] leading-4 text-faint">
                  {option.hint}
                </span>
              </button>
            ))}
          </div>

          <label htmlFor={`report-details-${postId}`} className="sr-only">
            Комментарий к жалобе
          </label>
          <textarea
            id={`report-details-${postId}`}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="Комментарий (необязательно)"
            className="mt-1.5 min-h-[54px] w-full resize-none rounded-xl border border-line bg-[var(--color-field)] px-2.5 py-2 text-[11.5px] leading-4 text-ink outline-none transition-colors placeholder:text-faint focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
          />

          {error ? (
            <p role="alert" className="mt-1.5 px-1 text-[11px] text-[#f0a9b5]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-accent text-[11.5px] font-bold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FlagIcon size={13} />
            {pending ? "Отправляем…" : "Отправить жалобу"}
          </button>
        </form>
      ) : null}

      {notice ? (
        <span className="absolute right-0 top-8 z-20 flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-panel px-3 py-1.5 text-[11px] text-[#bfe8cd] shadow-lg">
          <CheckIcon size={12} /> {notice}
        </span>
      ) : null}

      {error && !open ? (
        <span
          role="alert"
          className="absolute right-0 top-8 z-20 whitespace-nowrap rounded-full border border-[#5c2b34] bg-[#241318] px-3 py-1.5 text-[11px] text-[#f0b7c0]"
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}
