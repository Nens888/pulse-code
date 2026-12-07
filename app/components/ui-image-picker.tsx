"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { imageFileToBackground } from "@/lib/ui-image";
import { ImageIcon } from "./icons";

/** Выбор фоновой картинки: сжатие, превью и удаление. */
export function UiImagePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      onChange(await imageFileToBackground(file));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Не удалось загрузить картинку.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFile}
        className="sr-only"
        tabIndex={-1}
      />

      <div className="flex items-stretch gap-2.5">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          aria-label={value ? "Заменить картинку" : "Загрузить картинку"}
          className="relative h-[68px] w-[116px] shrink-0 overflow-hidden rounded-xl border border-line/80 bg-[var(--color-field)] text-faint transition-colors hover:border-accent/45 disabled:opacity-60"
        >
          {value ? (
            <Image
              src={value}
              alt=""
              fill
              sizes="116px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <span className="grid h-full w-full place-items-center">
              <ImageIcon size={20} />
            </span>
          )}
        </button>

        <div className="flex min-w-0 flex-col items-start justify-center gap-1.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line/80 px-2.5 text-[11px] font-medium text-soft transition-colors hover:border-accent/45 hover:text-accent disabled:opacity-50"
          >
            <ImageIcon size={12} />
            {busy ? "Готовим…" : value ? "Заменить" : "Загрузить"}
          </button>

          {value ? (
            <button
              type="button"
              onClick={() => onChange("")}
              disabled={busy}
              className="px-1 text-[10.5px] text-faint transition-colors hover:text-[#f0a9b5] disabled:opacity-50"
            >
              Убрать картинку
            </button>
          ) : (
            <p className="px-1 text-[10px] leading-4 text-faint">
              JPG, PNG, WebP до 20 МБ
            </p>
          )}
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-1.5 text-[10.5px] leading-4 text-[#f0a9b5]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
