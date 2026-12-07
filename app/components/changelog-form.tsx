"use client";

import Image from "next/image";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  createChangelogEntry,
  type ChangelogState,
} from "@/app/actions/changelog";
import { CheckIcon, CloseIcon, ImageIcon, SparkleIcon } from "./icons";

const initialState: ChangelogState = {};

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const inputClass =
  "h-9 rounded-xl border border-line bg-[var(--color-field)] px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15";

const textareaClass =
  "min-h-[62px] rounded-xl border border-line bg-[var(--color-field)] px-3 py-2 text-[12.5px] leading-5 text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15";

const fields = [
  { name: "added", label: "Добавлено", color: "text-accent" },
  { name: "fixed", label: "Исправлено", color: "text-[#f0a9b5]" },
  { name: "improved", label: "Улучшено", color: "text-violet" },
] as const;

export function ChangelogForm({
  suggestedVersion,
}: {
  suggestedVersion: string;
}) {
  const [state, formAction, pending] = useActionState(
    createChangelogEntry,
    initialState,
  );
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (state.ok) {
      router.refresh();
    }
  }, [state.ok, state.token, router]);

  return (
    <section className="ui-surface ui-surface-composer rounded-[24px] border border-accent/25 bg-composer p-4 sm:p-5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
            <SparkleIcon size={15} className="text-accent" />
            Новая запись devblog
          </span>
          <span className="mt-0.5 block text-[11.5px] leading-5 text-muted">
            Дата публикации подставится автоматически.
          </span>
        </span>
        <span className="shrink-0 rounded-full border border-line px-3 py-1 text-[11.5px] font-semibold text-[var(--color-soft)]">
          {open ? "Свернуть" : "Добавить"}
        </span>
      </button>

      {open ? (
        <ChangelogFields
          key={state.token ?? 0}
          suggestedVersion={suggestedVersion}
          formAction={formAction}
          pending={pending}
          state={state}
        />
      ) : null}
    </section>
  );
}

function ChangelogFields({
  suggestedVersion,
  formAction,
  pending,
  state,
}: {
  suggestedVersion: string;
  formAction: (payload: FormData) => void;
  pending: boolean;
  state: ChangelogState;
}) {
  const [cover, setCover] = useState<{ url: string } | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  function releaseCover() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setCover(null);
  }

  function handleCover(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    const replaceUrl = () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };

    setCoverError(null);

    if (!file) {
      replaceUrl();
      setCover(null);
      return;
    }

    if (!ALLOWED.includes(file.type)) {
      replaceUrl();
      input.value = "";
      setCover(null);
      setCoverError("Поддерживаются JPG, PNG, WebP и GIF.");
      return;
    }

    if (file.size > MAX_BYTES) {
      replaceUrl();
      input.value = "";
      setCover(null);
      setCoverError("Картинка должна быть не больше 8 МБ.");
      return;
    }

    replaceUrl();
    objectUrlRef.current = URL.createObjectURL(file);
    setCover({ url: objectUrlRef.current });
  }

  function removeCover() {
    releaseCover();
    setCoverError(null);
  }

  const error = coverError ?? state.error;

  return (
    <form action={formAction} className="mt-3.5 flex flex-col gap-2.5">
      <div className="grid gap-2.5 sm:grid-cols-[132px_minmax(0,1fr)]">
        <label className="flex flex-col gap-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-faint">
          Версия
          <input
            name="version"
            defaultValue={suggestedVersion}
            maxLength={24}
            required
            autoComplete="off"
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-faint">
          Заголовок
          <input
            name="title"
            maxLength={140}
            required
            autoComplete="off"
            placeholder="Что изменилось?"
            className={inputClass}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-faint">
        Кратко
        <textarea
          name="summary"
          rows={2}
          maxLength={500}
          placeholder="Одно-два предложения о главном"
          className={textareaClass}
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-faint">
          Обложка
        </span>

        <input
          ref={fileInputRef}
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleCover}
          className="sr-only"
          tabIndex={-1}
        />

        {cover ? (
          <div className="relative w-full max-w-[300px]">
            <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-line/70 bg-[var(--color-field)]">
              <Image
                src={cover.url}
                alt="Обложка записи"
                fill
                unoptimized
                sizes="300px"
                className="object-cover"
              />
            </div>
            <button
              type="button"
              onClick={removeCover}
              aria-label="Убрать обложку"
              title="Убрать обложку"
              className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white backdrop-blur transition-colors hover:bg-[#8d2940]"
            >
              <CloseIcon size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-8 w-fit items-center gap-1.5 rounded-full border border-line/80 px-3 text-[11.5px] font-medium text-[var(--color-soft)] transition-colors hover:border-accent/45 hover:text-accent"
          >
            <ImageIcon size={14} />
            Добавить картинку
          </button>
        )}

        <span className="text-[10.5px] leading-4 text-faint">
          JPG, PNG, WebP или GIF до 8 МБ — покажется в записи над списком
          изменений.
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {fields.map((field) => (
          <label
            key={field.name}
            className="flex flex-col gap-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-faint"
          >
            <span className={field.color}>{field.label}</span>
            <textarea
              name={field.name}
              rows={4}
              maxLength={3000}
              placeholder="По одному пункту на строку"
              className={textareaClass}
            />
          </label>
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-[12px] leading-5 text-[#f0a9b5]">
          {error}
        </p>
      ) : null}

      {state.ok ? (
        <p
          role="status"
          className="flex items-center gap-1.5 text-[12px] leading-5 text-[#9fe0b0]"
        >
          <CheckIcon size={14} />
          Запись опубликована — она уже в списке.
        </p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[12.5px] font-bold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-45"
        >
          <CheckIcon size={15} />
          {pending ? "Публикуем…" : "Опубликовать запись"}
        </button>
      </div>
    </form>
  );
}
