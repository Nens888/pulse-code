"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { updateProfile, type ProfileState } from "@/app/actions/profile";
import type { SessionUser } from "@/lib/auth";
import { Avatar } from "./avatar";
import { CameraIcon, CloseIcon } from "./icons";
import { Portal } from "./portal";

const initialState: ProfileState = {};

export function EditProfileDialog({
  user,
  variant = "default",
}: {
  user: SessionUser;
  variant?: "default" | "wide";
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`shrink-0 rounded-full border border-accent/35 bg-accent/10 font-semibold text-accent transition-colors hover:bg-accent/20 ${
          variant === "wide"
            ? "h-10 px-4 text-[13px]"
            : "h-9 px-4 text-[12.5px]"
        }`}
      >
        Редактировать профиль
      </button>

      {open ? (
        <EditProfileForm user={user} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}

function EditProfileForm({
  user,
  onClose,
}: {
  user: SessionUser;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    updateProfile,
    initialState,
  );
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [avatarName, setAvatarName] = useState<string | null>(null);
  const [coverName, setCoverName] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!state.ok) {
      return;
    }

    onClose();
  }, [state.ok, state.token, onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  useEffect(() => {
    return () => {
      if (coverPreview) {
        URL.revokeObjectURL(coverPreview);
      }
    };
  }, [coverPreview]);

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }

    setAvatarName(file.name);
    setAvatarPreview(URL.createObjectURL(file));
  }

  function handleCoverChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (coverPreview) {
      URL.revokeObjectURL(coverPreview);
    }

    setCoverName(file.name);
    setCoverPreview(URL.createObjectURL(file));
  }

  return (
    <Portal>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
      >
      <div className="max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-t-[28px] border border-line/80 bg-panel p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] sm:rounded-[28px] sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="edit-profile-title"
              className="font-display text-[24px] font-semibold leading-none text-ink"
            >
              Редактировать профиль
            </h2>
            <p className="mt-1.5 text-[12px] leading-5 text-muted">
              Имя, описание, аватар и шапка видны другим людям.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
          >
            <CloseIcon size={19} />
          </button>
        </div>

        <form action={formAction} className="mt-5 flex flex-col gap-4">
          <div>
            <div className="relative h-[118px] overflow-hidden rounded-2xl border border-line bg-[var(--color-field)]">
              <Image
                src={coverPreview ?? user.coverUrl ?? "/images/post-sunset.png"}
                alt="Шапка профиля"
                fill
                sizes="540px"
                unoptimized={Boolean(coverPreview)}
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
              <input
                ref={coverInputRef}
                id="cover-file"
                name="cover"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleCoverChange}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="absolute bottom-2.5 right-2.5 flex h-8 items-center gap-1.5 rounded-full bg-black/70 px-3 text-[11.5px] font-medium text-white backdrop-blur transition-colors hover:bg-black/85"
              >
                <CameraIcon size={15} />
                {coverName ? "Файл выбран" : "Изменить шапку"}
              </button>
            </div>
            {coverName ? (
              <p className="mt-1.5 truncate text-[11px] text-faint">
                {coverName}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <Avatar
                src={avatarPreview ?? user.avatarUrl}
                alt={user.displayName}
                name={user.displayName}
                size={68}
              />
              <input
                ref={avatarInputRef}
                id="avatar-file"
                name="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarChange}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Изменить аватар"
                className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border border-line bg-[var(--color-elevated)] text-[var(--color-soft)] transition-colors hover:bg-[var(--color-line-strong)] hover:text-accent"
              >
                <CameraIcon size={14} />
              </button>
            </div>
            <div className="min-w-0">
              <p className="text-[12.5px] font-medium text-[var(--color-soft)]">Аватар</p>
              <p className="mt-0.5 text-[11px] leading-4 text-faint">
                JPG, PNG, WebP или GIF. До 2 МБ.
              </p>
              {avatarName ? (
                <p className="mt-1 truncate text-[11px] text-faint">
                  {avatarName}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="display-name"
              className="text-[12.5px] font-medium text-[var(--color-soft)]"
            >
              Имя профиля
            </label>
            <input
              id="display-name"
              name="displayName"
              type="text"
              required
              maxLength={50}
              defaultValue={user.displayName}
              placeholder="Как вас показывать"
              className="h-11 w-full rounded-xl border border-line bg-[var(--color-field)] px-3.5 text-[14px] text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
            />
            <p className="text-[11px] leading-4 text-faint">
              Отображается без @. Ваш @{user.username} изменить нельзя.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="profile-bio"
                className="text-[12.5px] font-medium text-[var(--color-soft)]"
              >
                О себе
              </label>
              <span className="text-[10.5px] text-faint">до 160 символов</span>
            </div>
            <textarea
              id="profile-bio"
              name="bio"
              rows={3}
              maxLength={160}
              defaultValue={user.bio ?? ""}
              placeholder="Пара слов о вас: чем занимаетесь, что любите, о чём думаете"
              className="w-full resize-none rounded-xl border border-line bg-[var(--color-field)] px-3.5 py-2.5 text-[13.5px] leading-5 text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
            />
          </div>

          {state.error ? (
            <p
              role="alert"
              className="rounded-xl border border-[#5c2b34] bg-[#241318] px-3.5 py-2.5 text-[12.5px] leading-5 text-[#f0b7c0]"
            >
              {state.error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-full px-4 text-[12.5px] font-medium text-muted transition-colors hover:bg-white/[0.05] hover:text-ink"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={pending}
              className="h-9 rounded-full bg-accent px-5 text-[12.5px] font-bold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? "Сохраняем…" : "Сохранить"}
            </button>
          </div>
        </form>
      </div>
      </div>
    </Portal>
  );
}
