"use client";

import { useRef, useState } from "react";
import {
  UI_ACCENTS,
  UI_BACKGROUNDS,
  UI_CUSTOM_ACCENTS,
  UI_CUSTOM_BACKGROUNDS,
  UI_FONTS,
  buildUiProfile,
  type UiSettings,
  type UiSlot,
} from "@/lib/ui-settings";
import { ColorPicker } from "./color-picker";
import { CheckIcon, ResetIcon, SparkleIcon, TrashIcon } from "./icons";
import { resetTheme } from "./theme";
import { UiImagePicker } from "./ui-image-picker";
import {
  resetUiSettings,
  saveSlots,
  saveUiProfile,
  updateUiSettings,
  useUiProfile,
  useUiSlots,
} from "./ui-settings-store";

const SECTION_TITLE = "text-[12.5px] font-semibold text-ink";
const SECTION_HINT = "mt-0.5 text-[11px] leading-4 text-muted";
const CHIP_BASE =
  "flex items-center gap-2 rounded-full border py-1 pl-1 pr-2.5 text-[11.5px] font-medium transition-colors";
const CHIP_ACTIVE = "border-accent/60 bg-accent/10 text-ink";
const CHIP_IDLE =
  "border-line/70 bg-white/[0.02] text-muted hover:border-accent/35 hover:text-ink";

const smallButton =
  "inline-flex h-7 items-center gap-1 rounded-full border border-line/80 px-2.5 text-[11px] font-medium text-soft transition-colors hover:border-accent/45 hover:text-accent disabled:opacity-40";

function formatSavedAt(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function UiCustomizer({ userId }: { userId: string }) {
  const profile = useUiProfile();
  const settings = profile.settings;
  const slots = useUiSlots(userId);

  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | null>(null);

  function update(partial: Partial<UiSettings>) {
    updateUiSettings(partial);
  }

  function flash(message: string) {
    setNotice(message);

    if (noticeTimer.current) {
      window.clearTimeout(noticeTimer.current);
    }

    noticeTimer.current = window.setTimeout(() => setNotice(null), 2400);
  }

  function saveToSlot(index: number) {
    const next = slots.map((slot, slotIndex) =>
      slotIndex === index
        ? { profile: buildUiProfile(settings), savedAt: new Date().toISOString() }
        : slot,
    ) as UiSlot[];

    if (!saveSlots(userId, next)) {
      flash("Не хватило места в браузере. Очистите другой слот и повторите.");
      return;
    }

    flash(`Сохранено в слот ${index + 1}`);
  }

  function applySlot(index: number) {
    const slot = slots[index];

    if (!slot) {
      return;
    }

    saveUiProfile(buildUiProfile(slot.profile.settings));
    flash(`Применён слот ${index + 1}`);
  }

  function clearSlot(index: number) {
    const next = slots.map((slot, slotIndex) =>
      slotIndex === index ? null : slot,
    ) as UiSlot[];

    saveSlots(userId, next);
    flash(`Слот ${index + 1} очищен`);
  }

  function resetAll() {
    const confirmed = window.confirm(
      "Сбросить оформление до заводских настроек? Фон, картинка, шрифт, цвета, прозрачность, стекло, раскладка и тема вернутся к исходным.",
    );

    if (!confirmed) {
      return;
    }

    resetUiSettings();
    resetTheme();
    flash("Настройки сброшены");
  }

  const backgroundActive = (id: string) => settings.background === id;
  const accentActive = (id: string) => settings.accent === id;
  const customBackground = settings.background === "custom";
  const customAccent = settings.accent === "custom";

  return (
    <div className="flex flex-col gap-5">
      {/* Фон */}
      <div>
        <h3 className={SECTION_TITLE}>Фон</h3>
        <p className={SECTION_HINT}>
          Меняет не только подложку, но и оттенки панелей, границ и текста.
        </p>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {UI_BACKGROUNDS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => update({ background: preset.id })}
              aria-pressed={backgroundActive(preset.id)}
              className={`${CHIP_BASE} ${
                backgroundActive(preset.id) ? CHIP_ACTIVE : CHIP_IDLE
              }`}
            >
              <span
                aria-hidden="true"
                className="h-6 w-6 rounded-full border border-white/10"
                style={{ background: preset.preview }}
              />
              {preset.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => update({ background: "custom" })}
            aria-pressed={customBackground}
            className={`${CHIP_BASE} ${
              customBackground ? CHIP_ACTIVE : CHIP_IDLE
            }`}
          >
            <span
              aria-hidden="true"
              className="h-6 w-6 rounded-full border border-white/10"
              style={{
                background: `linear-gradient(135deg, ${settings.backgroundCustom}, #ffffff22)`,
              }}
            />
            Свой цвет
          </button>
        </div>

        {customBackground ? (
          <div className="mt-2.5">
            <ColorPicker
              label="Свой цвет фона"
              value={settings.backgroundCustom}
              swatches={UI_CUSTOM_BACKGROUNDS}
              onChange={(next) =>
                update({ background: "custom", backgroundCustom: next })
              }
            />
          </div>
        ) : null}
      </div>

      {/* Фоновое изображение */}
      <div className="border-t border-line/60 pt-4">
        <h3 className={SECTION_TITLE}>Фоновое изображение</h3>
        <p className={SECTION_HINT}>
          Картинка на всю страницу поверх цвета фона. Затемнение и размытие
          помогают тексту оставаться читаемым.
        </p>

        <div className="mt-2.5">
          <UiImagePicker
            value={settings.backgroundImage}
            onChange={(next) => update({ backgroundImage: next })}
          />
        </div>

        <div
          className={`mt-3 grid gap-3 transition-opacity ${
            settings.backgroundImage ? "" : "pointer-events-none opacity-40"
          }`}
        >
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[11.5px] text-soft">Затемнение</span>
              <span className="text-[11.5px] font-semibold tabular-nums text-accent">
                {settings.backgroundDim}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={settings.backgroundDim}
              disabled={!settings.backgroundImage}
              aria-label="Затемнение фонового изображения"
              onChange={(event) =>
                update({ backgroundDim: Number(event.currentTarget.value) })
              }
              className="mt-2 w-full cursor-pointer accent-[var(--color-accent)]"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[11.5px] text-soft">Размытие</span>
              <span className="text-[11.5px] font-semibold tabular-nums text-accent">
                {settings.backgroundBlur}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              step={1}
              value={settings.backgroundBlur}
              disabled={!settings.backgroundImage}
              aria-label="Размытие фонового изображения"
              onChange={(event) =>
                update({ backgroundBlur: Number(event.currentTarget.value) })
              }
              className="mt-2 w-full cursor-pointer accent-[var(--color-accent)]"
            />
          </div>
        </div>
      </div>

      {/* Акцент */}
      <div className="border-t border-line/60 pt-4">
        <h3 className={SECTION_TITLE}>Цвет акцента</h3>
        <p className={SECTION_HINT}>
          Кнопки, ссылки, значки и подсветка активных пунктов.
        </p>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {UI_ACCENTS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => update({ accent: preset.id })}
              aria-pressed={accentActive(preset.id)}
              className={`${CHIP_BASE} ${
                accentActive(preset.id) ? CHIP_ACTIVE : CHIP_IDLE
              }`}
            >
              <span
                aria-hidden="true"
                className="grid h-6 w-6 place-items-center rounded-full border border-white/10"
                style={{
                  background:
                    preset.color ||
                    "linear-gradient(135deg, var(--color-accent), var(--color-violet))",
                }}
              >
                {accentActive(preset.id) ? (
                  <CheckIcon
                    size={12}
                    className="text-black/70"
                    strokeWidth={2.6}
                  />
                ) : null}
              </span>
              {preset.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => update({ accent: "custom" })}
            aria-pressed={customAccent}
            className={`${CHIP_BASE} ${
              customAccent ? CHIP_ACTIVE : CHIP_IDLE
            }`}
          >
            <span
              aria-hidden="true"
              className="h-6 w-6 rounded-full border border-white/10"
              style={{
                background: `linear-gradient(135deg, ${settings.accentCustom}, #ffffff22)`,
              }}
            />
            Свой цвет
          </button>
        </div>

        {customAccent ? (
          <div className="mt-2.5">
            <ColorPicker
              label="Свой цвет акцента"
              value={settings.accentCustom}
              swatches={UI_CUSTOM_ACCENTS}
              onChange={(next) =>
                update({ accent: "custom", accentCustom: next })
              }
            />
          </div>
        ) : null}
      </div>

      {/* Шрифт */}
      <div className="border-t border-line/60 pt-4">
        <h3 className={SECTION_TITLE}>Шрифт интерфейса</h3>
        <p className={SECTION_HINT}>
          Текст ленты, чатов и настроек. Заголовки остаются акцентными.
        </p>

        <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {UI_FONTS.map((font) => {
            const active = settings.font === font.id;

            return (
              <button
                key={font.id}
                type="button"
                onClick={() => update({ font: font.id })}
                aria-pressed={active}
                className={`flex flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                  active ? CHIP_ACTIVE : CHIP_IDLE
                }`}
              >
                <span
                  className="text-[17px] font-semibold leading-6 text-ink"
                  style={{ fontFamily: font.stack || "var(--font-inter)" }}
                >
                  Aa
                </span>
                <span className="text-[11px] font-medium leading-4">
                  {font.label}
                </span>
                <span className="text-[9.5px] leading-3 text-faint">
                  {font.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Прозрачность */}
      <div className="border-t border-line/60 pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className={SECTION_TITLE}>Прозрачность плашек</h3>
          <span className="text-[11.5px] font-semibold tabular-nums text-accent">
            {settings.surfaceOpacity}%
          </span>
        </div>
        <p className={SECTION_HINT}>
          Посты, тренды, «Кого читать», чаты и разделы настроек.
        </p>

        <input
          type="range"
          min={40}
          max={100}
          step={1}
          value={settings.surfaceOpacity}
          aria-label="Прозрачность плашек"
          onChange={(event) =>
            update({ surfaceOpacity: Number(event.currentTarget.value) })
          }
          className="mt-2.5 w-full cursor-pointer accent-[var(--color-accent)]"
        />
        <div className="flex justify-between text-[10.5px] text-faint">
          <span>Прозрачнее</span>
          <span>Плотнее</span>
        </div>
      </div>

      {/* Жидкое стекло */}
      <div className="border-t border-line/60 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className={SECTION_TITLE}>Жидкое стекло</h3>
            <p className={SECTION_HINT}>
              Размывает фон под плашками и добавляет мягкий блик.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.glass}
            aria-label="Жидкое стекло"
            onClick={() => update({ glass: !settings.glass })}
            className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors ${
              settings.glass
                ? "border-accent/60 bg-accent/35"
                : "border-line bg-white/[0.04]"
            }`}
          >
            <span
              className={`absolute top-0.5 h-[18px] w-[18px] rounded-full bg-ink transition-all ${
                settings.glass ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        <div
          className={`mt-3 transition-opacity ${
            settings.glass ? "" : "pointer-events-none opacity-40"
          }`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[11.5px] text-soft">Сила размытия</span>
            <span className="text-[11.5px] font-semibold tabular-nums text-accent">
              {settings.glassBlur}px
            </span>
          </div>
          <input
            type="range"
            min={6}
            max={24}
            step={1}
            value={settings.glassBlur}
            disabled={!settings.glass}
            aria-label="Сила размытия"
            onChange={(event) =>
              update({ glassBlur: Number(event.currentTarget.value) })
            }
            className="mt-2 w-full cursor-pointer accent-[var(--color-accent)]"
          />
        </div>
      </div>

      {/* Слоты */}
      <div className="border-t border-line/60 pt-4">
        <h3 className={SECTION_TITLE}>Мои темы</h3>
        <p className={SECTION_HINT}>
          Три слота на аккаунт. Сохраняются в этом браузере.
        </p>

        <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
          {[0, 1, 2].map((index) => {
            const slot = slots[index] ?? null;

            return (
              <div
                key={index}
                className="flex flex-col gap-2 rounded-2xl border border-line/70 bg-white/[0.02] p-2.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11.5px] font-semibold text-ink">
                    Слот {index + 1}
                  </span>
                  {slot ? (
                    <span className="text-[10px] tabular-nums text-faint">
                      {formatSavedAt(slot.savedAt)}
                    </span>
                  ) : (
                    <span className="text-[10px] text-faint">пусто</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {slot ? (
                    <>
                      <button
                        type="button"
                        onClick={() => applySlot(index)}
                        className={smallButton}
                      >
                        Применить
                      </button>
                      <button
                        type="button"
                        onClick={() => saveToSlot(index)}
                        className={smallButton}
                        title="Перезаписать слот текущими настройками"
                      >
                        Обновить
                      </button>
                      <button
                        type="button"
                        onClick={() => clearSlot(index)}
                        aria-label={`Удалить слот ${index + 1}`}
                        title="Удалить"
                        className="grid h-7 w-7 place-items-center rounded-full border border-line/80 text-faint transition-colors hover:border-[#5c2b34] hover:text-[#f0b7c0]"
                      >
                        <TrashIcon size={13} />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => saveToSlot(index)}
                      className={smallButton}
                    >
                      <SparkleIcon size={12} />
                      Сохранить сюда
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Сброс */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-4">
        <div className="min-w-0">
          <p className="text-[11.5px] font-medium text-soft">
            {notice ?? "Изменения сохраняются в этом браузере."}
          </p>
          <p className="mt-0.5 text-[10.5px] leading-4 text-faint">
            Заводские настройки: тема «Хэллоуин», фон и акцент из темы,
            прозрачность 80%, стекло выключено, шрифт Inter, без картинок.
          </p>
        </div>

        <button
          type="button"
          onClick={resetAll}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#5c2b34] bg-[#241318] px-3 text-[11.5px] font-semibold text-[#f0b7c0] transition-colors hover:bg-[#301820]"
        >
          <ResetIcon size={14} />
          Сбросить всё
        </button>
      </div>
    </div>
  );
}
