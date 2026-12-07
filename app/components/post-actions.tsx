"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createComment, deleteComment } from "@/app/actions/posts";
import type { SessionUser } from "@/lib/auth";
import type { FeedComment } from "@/lib/posts";
import { Avatar } from "./avatar";
import {
  CloseIcon,
  CommentIcon,
  ReplyIcon,
  SendIcon,
  TrashIcon,
} from "./icons";
import { LikeButton } from "./like-button";
import { RepostButton } from "./repost-button";
import { ShareButton } from "./share-button";
import { VerifiedBadge } from "./verified-badge";

export function PostActions({
  postId,
  liked,
  likeCount,
  reposted,
  repostCount,
  initialComments,
  currentUser,
  defaultOpenComments = false,
}: {
  postId: string;
  liked: boolean;
  likeCount: number;
  reposted: boolean;
  repostCount: number;
  initialComments: FeedComment[];
  currentUser: SessionUser | null;
  defaultOpenComments?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpenComments);
  const [addedComments, setAddedComments] = useState<FeedComment[]>([]);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [replyTarget, setReplyTarget] = useState<FeedComment | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const comments = useMemo(() => {
    const known = new Set(initialComments.map((comment) => comment.id));

    return [
      ...initialComments,
      ...addedComments.filter((comment) => !known.has(comment.id)),
    ].filter((comment) => !deletedIds.has(comment.id));
  }, [initialComments, addedComments, deletedIds]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    if (replyTarget) {
      formData.set("replyToId", replyTarget.id);
    }

    setError(null);
    startTransition(async () => {
      const result = await createComment(formData);

      if (result.comment) {
        const comment = result.comment;

        setAddedComments((current) => [...current, comment]);
        formRef.current?.reset();
        setReplyTarget(null);
      } else {
        setError(result.error ?? "Не удалось отправить комментарий.");
      }
    });
  }

  function startReply(comment: FeedComment) {
    setReplyTarget(comment);
    setError(null);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }

  function removeComment(comment: FeedComment) {
    if (
      !window.confirm(
        "Удалить комментарий? Ответы на него останутся без цитаты.",
      )
    ) {
      return;
    }

    setError(null);
    setDeletingId(comment.id);

    void deleteComment(comment.id).then((result) => {
      setDeletingId(null);

      if (result.error) {
        setError(result.error);
        return;
      }

      setDeletedIds((current) => new Set(current).add(comment.id));

      if (replyTarget?.id === comment.id) {
        setReplyTarget(null);
      }

      router.refresh();
    });
  }

  function jumpToComment(commentId: string) {
    const element = document.getElementById(`comment-${commentId}`);

    if (!element) {
      return;
    }

    element.scrollIntoView({ behavior: "smooth", block: "center" });

    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }

    setHighlightId(commentId);
    highlightTimerRef.current = window.setTimeout(
      () => setHighlightId(null),
      1800,
    );
  }

  const displayName = currentUser?.displayName ?? "Вы";

  return (
    <div className="mt-3.5 border-t border-line/50 pt-2.5">
      <div className="flex items-center gap-1">
        <LikeButton postId={postId} liked={liked} count={likeCount} />

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          title={open ? "Скрыть комментарии" : "Комментарии"}
          className={`flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] tabular-nums transition-colors ${
            open
              ? "bg-white/[0.06] text-ink"
              : "text-muted hover:bg-white/[0.05] hover:text-ink"
          }`}
        >
          <CommentIcon size={19} />
          <span>{comments.length}</span>
        </button>

        <RepostButton
          postId={postId}
          reposted={reposted}
          count={repostCount}
        />

        <ShareButton postId={postId} />
      </div>

      {open ? (
        <div className="mt-2.5 border-t border-line/50 pt-3">
          {comments.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {comments.map((comment) => {
                const isMine = Boolean(
                  currentUser && comment.author?.id === currentUser.id,
                );
                const highlighted = highlightId === comment.id;

                return (
                  <li
                    key={comment.id}
                    id={`comment-${comment.id}`}
                    className={`flex items-start gap-2.5 rounded-2xl transition-colors duration-500 ${
                      highlighted
                        ? "bg-accent/10 ring-1 ring-accent/30"
                        : "ring-0"
                    }`}
                  >
                    <Avatar
                      src={comment.author?.avatarUrl}
                      alt={comment.author?.displayName ?? "Пользователь"}
                      name={comment.author?.displayName ?? "Пользователь"}
                      size={30}
                    />
                    <div className="min-w-0 flex-1 rounded-2xl bg-white/[0.03] px-3 py-2">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-[13px] font-semibold text-ink">
                          {comment.author?.displayName ?? "Пользователь"}
                        </span>
                        {comment.author?.isAdmin ? (
                          <VerifiedBadge size={13} className="self-center" />
                        ) : null}
                        <span className="text-[11px] text-faint">
                          @{comment.author?.username ?? "user"}
                        </span>
                        <span className="text-[11px] text-faint">
                          · {comment.timeLabel}
                        </span>
                      </div>

                      {comment.replyTo ? (
                        <button
                          type="button"
                          onClick={() => jumpToComment(comment.replyTo?.id ?? "")}
                          title="Перейти к комментарию"
                          className="mt-1 flex w-full flex-col items-start rounded-lg border-l-2 border-accent/60 bg-black/15 px-2 py-1 text-left transition-opacity hover:opacity-85"
                        >
                          <span className="text-[10.5px] font-semibold text-accent">
                            {comment.replyTo.authorName}
                          </span>
                          <span className="line-clamp-2 text-[11px] leading-4 text-muted">
                            {comment.replyTo.content}
                          </span>
                        </button>
                      ) : null}

                      <p className="mt-0.5 whitespace-pre-wrap break-words text-[13.5px] leading-5 text-[var(--color-soft)]">
                        {comment.content}
                      </p>

                      <div className="mt-1 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => startReply(comment)}
                          className="flex items-center gap-1 text-[10.5px] font-semibold text-faint transition-colors hover:text-accent"
                        >
                          <ReplyIcon size={12} /> Ответить
                        </button>

                        {isMine ? (
                          <button
                            type="button"
                            onClick={() => removeComment(comment)}
                            disabled={deletingId === comment.id}
                            className="flex items-center gap-1 text-[10.5px] font-semibold text-faint transition-colors hover:text-[#f0a9b5] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <TrashIcon size={12} />
                            {deletingId === comment.id
                              ? "Удаляем…"
                              : "Удалить"}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[13px] leading-5 text-faint">
              Комментариев пока нет. Будьте первым.
            </p>
          )}

          {currentUser ? (
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="mt-3"
            >
              <input type="hidden" name="postId" value={postId} />

              {replyTarget ? (
                <div className="mb-2 flex items-center gap-2 rounded-xl border border-line bg-[var(--color-field)]/70 p-2">
                  <span className="h-7 w-0.5 shrink-0 rounded-full bg-accent" />
                  <ReplyIcon size={13} className="shrink-0 text-accent" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold text-accent">
                      Ответ{" "}
                      {replyTarget.author?.displayName ?? "пользователю"}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted">
                      {replyTarget.content}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTarget(null)}
                    aria-label="Отменить ответ"
                    title="Отменить ответ"
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.08] hover:text-ink"
                  >
                    <CloseIcon size={13} />
                  </button>
                </div>
              ) : null}

              <div className="flex items-center gap-2">
                <Avatar
                  src={currentUser.avatarUrl}
                  alt={displayName}
                  name={displayName}
                  size={30}
                />
                <label htmlFor={`comment-${postId}`} className="sr-only">
                  Написать комментарий
                </label>
                <input
                  ref={inputRef}
                  id={`comment-${postId}`}
                  name="content"
                  type="text"
                  required
                  maxLength={2000}
                  autoComplete="off"
                  placeholder={
                    replyTarget
                      ? "Написать ответ..."
                      : "Написать комментарий..."
                  }
                  className="h-9 min-w-0 flex-1 rounded-full border border-line bg-[var(--color-field)] px-3 text-[13.5px] text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
                />
                <button
                  type="submit"
                  disabled={pending}
                  aria-label="Отправить комментарий"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <SendIcon size={17} />
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-3 text-[12px] text-muted">
              Войдите, чтобы оставить комментарий.
            </p>
          )}

          {error ? (
            <p
              className="mt-2 text-[12.5px] leading-5 text-[#f0a9b5]"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
