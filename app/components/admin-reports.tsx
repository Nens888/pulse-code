"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { adminDeletePost } from "@/app/actions/admin";
import type { PostReport } from "@/lib/reports";
import { Avatar } from "./avatar";
import { FlagIcon, TrashIcon } from "./icons";

export function AdminReports({
  reports,
  available,
}: {
  reports: PostReport[];
  available: boolean;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function removePost(report: PostReport) {
    if (!report.post) {
      return;
    }

    const author = report.post.author?.displayName ?? "пользователя";

    if (
      !window.confirm(
        `Удалить пост ${author}? Все жалобы на него тоже исчезнут.`,
      )
    ) {
      return;
    }

    setError(null);
    setPendingId(report.id);

    startTransition(async () => {
      const result = await adminDeletePost(report.post?.id ?? "");

      setPendingId(null);

      if (result.error) {
        setError(result.error);
        return;
      }

      router.refresh();
    });
  }

  return (
    <section className="ui-surface rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
            <FlagIcon size={16} className="text-accent" />
            Жалобы на посты
          </h2>
          <p className="mt-0.5 text-[11.5px] leading-5 text-muted">
            Что пользователи отметили как нарушение. Пост можно открыть или
            удалить сразу.
          </p>
        </div>

        <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[10.5px] font-bold leading-none text-accent">
          {available ? reports.length : "—"}
        </span>
      </div>

      {!available ? (
        <div className="mt-3 rounded-2xl border border-[#5c2b34] bg-[#241318] p-3">
          <p className="text-[11.5px] font-semibold text-[#f0b7c0]">
            Таблица жалоб ещё не создана
          </p>
          <p className="mt-1 text-[11px] leading-5 text-[#f0b7c0]/85">
            Примените{" "}
            <code className="rounded bg-black/20 px-1 py-0.5 text-[10.5px]">
              20261029010000_pins_replies_reports.sql
            </code>{" "}
            в Supabase, чтобы жалобы начали приходить в панель.
          </p>
        </div>
      ) : reports.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-line/60 bg-white/[0.02] p-3 text-[11.5px] leading-5 text-muted">
          Пока жалоб нет. Когда кто-то нажмёт «Пожаловаться» под постом, запись
          появится здесь.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          {reports.map((report) => (
            <li
              key={report.id}
              className="rounded-2xl border border-line/60 bg-white/[0.02] p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 rounded-full border border-[#5c2b34] bg-[#241318] px-2 py-0.5 text-[10.5px] font-semibold text-[#f0b7c0]">
                  <FlagIcon size={11} /> {report.reasonLabel}
                </span>
                <span className="text-[10.5px] text-faint">
                  {report.timeLabel}
                </span>
                <span className="ml-auto flex items-center gap-1.5 text-[10.5px] text-muted">
                  <Avatar
                    src={report.reporter.avatarUrl}
                    alt={report.reporter.displayName}
                    name={report.reporter.displayName}
                    size={18}
                  />
                  @{report.reporter.username}
                </span>
              </div>

              {report.details ? (
                <p className="mt-2 rounded-xl border border-line/50 bg-[var(--color-field)]/60 px-2.5 py-1.5 text-[11.5px] leading-5 text-[var(--color-soft)]">
                  «{report.details}»
                </p>
              ) : null}

              {report.post ? (
                <div className="mt-2">
                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[11px] text-faint">
                    <span className="font-semibold text-[var(--color-soft)]">
                      {report.post.author?.displayName ?? "Пользователь"}
                    </span>
                    <span>@{report.post.author?.username ?? "user"}</span>
                    <span>· {report.post.timeLabel}</span>
                    {report.post.mediaCount > 0 ? (
                      <span>· {report.post.mediaCount} влож.</span>
                    ) : null}
                  </div>
                  <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words rounded-xl bg-black/15 px-2.5 py-2 text-[12.5px] leading-5 text-[var(--color-soft)]">
                    {report.post.preview}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/post/${report.post.id}`}
                      className="flex h-7 items-center rounded-full border border-line bg-white/[0.03] px-3 text-[11px] font-semibold text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
                    >
                      Открыть пост
                    </Link>
                    <button
                      type="button"
                      onClick={() => removePost(report)}
                      disabled={pending || pendingId === report.id}
                      className="flex h-7 items-center gap-1.5 rounded-full border border-[#5c2b34] bg-[#241318] px-3 text-[11px] font-semibold text-[#f0b7c0] transition-colors hover:bg-[#301820] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <TrashIcon size={12} />
                      {pendingId === report.id
                        ? "Удаляем…"
                        : "Удалить пост"}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-[11.5px] text-faint">
                  Пост уже удалён или недоступен.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {error ? (
        <p role="alert" className="mt-2 px-1 text-[11.5px] text-[#f0a9b5]">
          {error}
        </p>
      ) : null}
    </section>
  );
}
