"use client";

import { useEffect } from "react";
import { CloseIcon } from "./icons";
import { Portal } from "./portal";
import { UiImagePicker } from "./ui-image-picker";
import { updateUiSettings, useUiProfile } from "./ui-settings-store";

/**
 * Настройка фона окна чата. Один фон на все диалоги: он хранится в браузере
 * рядом с остальным оформлением и не меняет фон всей страницы.
 */
export function ChatBackgroundDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const settings = useUiProfile().settings;

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const image = settings.chatBackgroundImage;

  return (
    <Portal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-background-title"
        onClick={onClose}
        className="fixed inset-0 z-[95] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6"
      >
        <div
          onClick={(event) => event.stopPropagation()}
          className="max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-t-[26px] border border-line/80 bg-panel p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] sm:rounded-[26px] sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="chat-background-title"
                className="font-display text-[22px] font-semibold leading-none text-ink"
              >
                Фон чата
              </h2>
              <p className="mt-1.5 text-[11.5px] leading-5 text-muted">
                Один фон для всех диалогов. Хранится в этом браузере и не меняет
                фон остальных страниц.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <div className="relative mt-4 h-[132px] overflow-hidden rounded-2xl border border-line/70 bg-[var(--color-field)]">
            {image ? (
              <div
                aria-hidden="true"
                className="absolute -inset-8 bg-cover bg-center"
                style={{
                  backgroundImage: `url("${image}")`,
                  filter: `blur(${settings.chatBackgroundBlur}px)`,
                }}
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center text-[11px] text-faint">
                Картинка не выбрана
              </div>
            )}

            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundColor: `rgba(0, 0, 0, ${
                  settings.chatBackgroundDim / 100
                })`,
              }}
            />

            <div className="relative flex h-full flex-col justify-end gap-1.5 p-3">
              <div className="max-w-[74%] rounded-xl rounded-bl-md border border-line/60 bg-[var(--color-elevated)]/90 px-2.5 py-1.5 text-[10.5px] leading-4 text-soft">
                Так выглядит переписка на этом фоне
              </div>
              <div className="ml-auto max-w-[70%] rounded-xl rounded-br-md bg-accent px-2.5 py-1.5 text-[10.5px] leading-4 text-[var(--color-accent-ink)]">
                Отлично, читается!
              </div>
            </div>
          </div>

          <div className="mt-3.5">
            <UiImagePicker
              value={image}
              onChange={(next) => updateUiSettings({ chatBackgroundImage: next })}
            />
          </div>

          <div
            className={`mt-4 grid gap-3 transition-opacity ${
              image ? "" : "pointer-events-none opacity-40"
            }`}
          >
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[11.5px] text-soft">Затемнение</span>
                <span className="text-[11.5px] font-semibold tabular-nums text-accent">
                  {settings.chatBackgroundDim}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                step={1}
                value={settings.chatBackgroundDim}
                disabled={!image}
                aria-label="Затемнение фона чата"
                onChange={(event) =>
                  updateUiSettings({
                    chatBackgroundDim: Number(event.currentTarget.value),
                  })
                }
                className="mt-2 w-full cursor-pointer accent-[var(--color-accent)]"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[11.5px] text-soft">Размытие</span>
                <span className="text-[11.5px] font-semibold tabular-nums text-accent">
                  {settings.chatBackgroundBlur}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                step={1}
                value={settings.chatBackgroundBlur}
                disabled={!image}
                aria-label="Размытие фона чата"
                onChange={(event) =>
                  updateUiSettings({
                    chatBackgroundBlur: Number(event.currentTarget.value),
                  })
                }
                className="mt-2 w-full cursor-pointer accent-[var(--color-accent)]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 h-10 w-full rounded-xl bg-accent text-[12.5px] font-semibold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft"
          >
            Готово
          </button>
        </div>
      </div>
    </Portal>
  );
}
