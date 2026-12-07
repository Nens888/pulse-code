"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import type { SessionUser } from "@/lib/auth";
import { createPost, type ComposerState } from "@/app/actions/posts";
import { Avatar } from "./avatar";
import { EMOJI } from "./emoji";
import { CloseIcon, ImageIcon, SendIcon, SmileIcon } from "./icons";
import { PostMedia } from "./post-media";

const initialState: ComposerState = {};

const MAX_FILES = 4;
const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

type FormAction = (payload: FormData) => void;

export function Composer({ user }: { user: SessionUser | null }) {
  const [state, formAction, pending] = useActionState(
    createPost,
    initialState,
  );

  return (
    <ComposerForm
      key={state.token ?? 0}
      user={user}
      state={state}
      formAction={formAction}
      pending={pending}
    />
  );
}

function ComposerForm({
  user,
  state,
  formAction,
  pending,
}: {
  user: SessionUser | null;
  state: ComposerState;
  formAction: FormAction;
  pending: boolean;
}) {
  const [content, setContent] = useState("");
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createdUrlsRef = useRef<string[]>([]);
  const router = useRouter();

  const displayName = user?.displayName ?? "Гость";
  const canSubmit = (content.trim().length > 0 || previews.length > 0) && !pending;

  useEffect(() => {
    if (state.ok) {
      router.refresh();
    }
  }, [state.ok, state.token, router]);

  useEffect(() => {
    const urls = createdUrlsRef.current;

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.target.files ?? []);
    const accepted: { file: File; url: string }[] = [];

    setFileError(null);

    for (const file of incoming) {
      if (!ALLOWED.includes(file.type)) {
        setFileError("Поддерживаются JPG, PNG, WebP и GIF.");
        continue;
      }

      if (file.size > MAX_BYTES) {
        setFileError("Каждая картинка должна быть не больше 8 МБ.");
        continue;
      }

      accepted.push({ file, url: URL.createObjectURL(file) });
      createdUrlsRef.current.push(accepted[accepted.length - 1].url);
    }

    const next = [...previews, ...accepted].slice(0, MAX_FILES);

    if (previews.length + accepted.length > MAX_FILES) {
      setFileError(`Можно прикрепить не больше ${MAX_FILES} картинок.`);
    }

    setPreviews(next);
    syncInput(next);
  }

  function syncInput(items: { file: File }[]) {
    if (!fileInputRef.current) {
      return;
    }

    const transfer = new DataTransfer();
    items.forEach((item) => transfer.items.add(item.file));
    fileInputRef.current.files = transfer.files;
  }

  function removeImage(index: number) {
    const next = previews.filter((_, itemIndex) => itemIndex !== index);
    const removed = previews[index];

    if (removed) {
      URL.revokeObjectURL(removed.url);
    }

    setPreviews(next);
    syncInput(next);
    setFileError(null);
  }

  function insertEmoji(emoji: string) {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? content.length;
    const next = `${content.slice(0, start)}${emoji}${content.slice(end)}`;

    setContent(next);
    setEmojiOpen(false);

    requestAnimationFrame(() => {
      textarea?.focus();
      const position = start + emoji.length;
      textarea?.setSelectionRange(position, position);
    });
  }

  const error = fileError ?? state.error;

  return (
    <section
      id="compose"
      className="ui-surface ui-surface-composer scroll-mt-24 overflow-hidden rounded-[26px] border border-accent/20 bg-composer p-3.5 shadow-[0_24px_70px_-60px_var(--accent-glow)] sm:p-4"
    >
      <form action={formAction}>
        <div className="flex gap-3">
          <Avatar
            src={user?.avatarUrl}
            alt={displayName}
            name={displayName}
            size={44}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <label htmlFor="composer-content" className="sr-only">
              Что нового?
            </label>
            <textarea
              ref={textareaRef}
              id="composer-content"
              name="content"
              rows={2}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Что нового?"
              maxLength={5000}
              className="mt-0.5 block min-h-[58px] w-full resize-none border-0 bg-transparent p-0 text-[15px] leading-6 text-ink outline-none placeholder:text-[var(--color-muted)]"
            />

            {previews.length > 0 ? (
              <PostMedia
                urls={previews.map((preview) => preview.url)}
                sizes="(min-width: 640px) 300px, 45vw"
                unoptimized
                className="mb-2"
                overlay={(index) => (
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label="Убрать картинку"
                    className="absolute right-1.5 top-1.5 z-10 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white backdrop-blur transition-colors hover:bg-[#8d2940]"
                  >
                    <CloseIcon size={14} />
                  </button>
                )}
              />
            ) : null}

            {error ? (
              <p
                className="mb-2 text-[12px] leading-5 text-[#f0a9b5]"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-auto flex items-center gap-1 pt-1">
              <input
                ref={fileInputRef}
                name="media"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFiles}
                className="sr-only"
                tabIndex={-1}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Добавить картинки"
                title="Добавить картинки"
                className="grid h-8 w-8 place-items-center rounded-full text-[var(--color-muted)] transition-colors hover:bg-white/[0.06] hover:text-accent"
              >
                <ImageIcon size={20} />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setEmojiOpen((value) => !value)}
                  aria-expanded={emojiOpen}
                  aria-label="Добавить эмодзи"
                  title="Добавить эмодзи"
                  className={`grid h-8 w-8 place-items-center rounded-full transition-colors ${
                    emojiOpen
                      ? "bg-accent/15 text-accent"
                      : "text-[var(--color-muted)] hover:bg-white/[0.06] hover:text-accent"
                  }`}
                >
                  <SmileIcon size={20} />
                </button>

                {emojiOpen ? (
                  <div className="absolute bottom-10 left-0 z-20 grid w-[236px] grid-cols-7 gap-1 rounded-2xl border border-line bg-panel p-2 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)]">
                    {EMOJI.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => insertEmoji(emoji)}
                        aria-label={`Вставить ${emoji}`}
                        className="grid h-7 w-7 place-items-center rounded-lg text-[17px] transition-transform hover:scale-125 hover:bg-white/[0.06]"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <span className="ml-1 text-[11px] text-faint">
                {previews.length > 0
                  ? `${previews.length}/${MAX_FILES}`
                  : ""}
              </span>

              <div className="ml-auto flex items-center gap-2">
                {content.length > 4500 ? (
                  <span className="text-[11px] tabular-nums text-faint">
                    {content.length}/5000
                  </span>
                ) : null}
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="flex h-8 items-center gap-1.5 rounded-full bg-accent px-3.5 text-[12px] font-bold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-45 sm:h-9 sm:px-4 sm:text-[12.5px]"
                >
                  <SendIcon size={14} />
                  {pending ? "Публикуем…" : "Опубликовать"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}
