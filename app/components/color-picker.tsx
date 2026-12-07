"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  hexToRgb,
  hsvToRgb,
  normalizeHex,
  parseColorInput,
  rgbToHex,
  rgbToHsv,
  type RgbColor,
} from "@/lib/ui-settings";
import { CheckIcon, ChevronRightIcon, CloseIcon } from "./icons";

const HUE_GRADIENT =
  "linear-gradient(to right, #ff0000, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000)";

const CHANNELS = [
  { key: "r", label: "R" },
  { key: "g", label: "G" },
  { key: "b", label: "B" },
] as const;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function displayHex(value: string): string {
  return (normalizeHex(value) ?? "#000000").toUpperCase();
}

function clampChannel(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

/**
 * Своя палитра вместо системного пикера: квадрат насыщенности/яркости,
 * полоса оттенков, поля RGB и строка, принимающая HEX или RGB-код.
 */
export function ColorPicker({
  value,
  label,
  swatches,
  onChange,
}: {
  value: string;
  label: string;
  swatches: readonly string[];
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [dropUp, setDropUp] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const squareRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);

  const panelId = useId();

  const hex = normalizeHex(value) ?? "#000000";
  const rgb = hexToRgb(hex);
  const hsv = rgbToHsv(rgb);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function commit(next: string) {
    setInvalid(false);

    if (next !== hex) {
      onChange(next);
    }
  }

  function togglePanel() {
    if (!open) {
      const rect = rootRef.current?.getBoundingClientRect();

      if (rect) {
        const below = window.innerHeight - rect.bottom;
        const above = rect.top;
        // Если снизу мало места, а сверху больше — раскрываем палитру вверх.
        setDropUp(below < 440 && above > below);
      }
    }

    setOpen((state) => !state);
  }

  function commitHsv(next: { h: number; s: number; v: number }) {
    commit(rgbToHex(hsvToRgb(next)));
  }

  function updateSquare(clientX: number, clientY: number) {
    const rect = squareRef.current?.getBoundingClientRect();

    if (!rect || rect.width === 0 || rect.height === 0) {
      return;
    }

    commitHsv({
      h: hsv.h,
      s: clamp01((clientX - rect.left) / rect.width),
      v: 1 - clamp01((clientY - rect.top) / rect.height),
    });
  }

  function updateHue(clientX: number) {
    const rect = hueRef.current?.getBoundingClientRect();

    if (!rect || rect.width === 0) {
      return;
    }

    // У чёрного и серого оттенок не виден — слегка поднимаем насыщенность.
    commitHsv({
      h: clamp01((clientX - rect.left) / rect.width) * 360,
      s: Math.max(hsv.s, 0.6),
      v: Math.max(hsv.v, 0.5),
    });
  }

  function handleSquareKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 0.1 : 0.02;
    let saturation = hsv.s;
    let value = hsv.v;

    switch (event.key) {
      case "ArrowLeft":
        saturation = clamp01(saturation - step);
        break;
      case "ArrowRight":
        saturation = clamp01(saturation + step);
        break;
      case "ArrowUp":
        value = clamp01(value + step);
        break;
      case "ArrowDown":
        value = clamp01(value - step);
        break;
      default:
        return;
    }

    event.preventDefault();
    commitHsv({ h: hsv.h, s: saturation, v: value });
  }

  function handleHueKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 10 : 1;
    let hue = hsv.h;

    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        hue -= step;
        break;
      case "ArrowRight":
      case "ArrowUp":
        hue += step;
        break;
      default:
        return;
    }

    event.preventDefault();
    commitHsv({
      h: (hue + 360) % 360,
      s: Math.max(hsv.s, 0.6),
      v: Math.max(hsv.v, 0.5),
    });
  }

  function commitChannel(
    channel: keyof RgbColor,
    input: HTMLInputElement,
  ) {
    const parsed = Number.parseInt(input.value, 10);

    if (!Number.isFinite(parsed)) {
      input.value = String(rgb[channel]);
      return;
    }

    const next = clampChannel(parsed);
    input.value = String(next);
    commit(rgbToHex({ ...rgb, [channel]: next }));
  }

  function commitText(input: HTMLInputElement) {
    const next = parseColorInput(input.value);

    if (!next) {
      input.value = displayHex(value);
      setInvalid(true);
      return;
    }

    setInvalid(false);
    input.value = next.toUpperCase();

    if (next !== hex) {
      onChange(next);
    }
  }

  function handleTextKey(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitText(event.currentTarget);
    }
  }

  const activePreset = swatches.find(
    (swatch) => normalizeHex(swatch) === hex,
  );

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        onClick={togglePanel}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={panelId}
        aria-label={`${label}: ${displayHex(hex)}`}
        className={`flex h-9 items-center gap-2 rounded-xl border bg-[var(--color-field)] pl-1.5 pr-2.5 transition-colors ${
          open
            ? "border-accent/60 ring-2 ring-accent/15"
            : "border-line hover:border-[var(--color-line-strong)]"
        }`}
      >
        <span
          aria-hidden="true"
          className="h-6 w-6 rounded-lg border border-white/15 shadow-inner"
          style={{ backgroundColor: hex }}
        />
        <span className="text-[12px] font-semibold uppercase tabular-nums tracking-wide text-ink">
          {displayHex(hex)}
        </span>
        <ChevronRightIcon
          size={13}
          strokeWidth={2.2}
          className={`text-faint transition-transform duration-200 ${
            open ? "-rotate-90" : "rotate-90"
          }`}
        />
      </button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label={label}
          className={`absolute left-0 z-40 max-h-[calc(100vh-2rem)] w-[262px] max-w-[calc(100vw-3rem)] overflow-y-auto rounded-2xl border border-line/80 bg-[var(--color-elevated)] p-3 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)] ${
            dropUp ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-faint">
              {label}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Закрыть палитру"
              className="grid h-6 w-6 place-items-center rounded-full text-faint transition-colors hover:bg-white/5 hover:text-ink"
            >
              <CloseIcon size={13} />
            </button>
          </div>

          <div
            ref={squareRef}
            role="slider"
            tabIndex={0}
            aria-label="Насыщенность и яркость"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(hsv.s * 100)}
            aria-valuetext={`Насыщенность ${Math.round(
              hsv.s * 100,
            )}%, яркость ${Math.round(hsv.v * 100)}%`}
            onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              updateSquare(event.clientX, event.clientY);
            }}
            onPointerMove={(event: ReactPointerEvent<HTMLDivElement>) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                updateSquare(event.clientX, event.clientY);
              }
            }}
            onKeyDown={handleSquareKey}
            className="relative mt-2.5 h-[132px] w-full cursor-crosshair touch-none overflow-hidden rounded-xl border border-white/10 outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            style={{
              backgroundColor: `hsl(${hsv.h} 100% 50%)`,
              backgroundImage:
                "linear-gradient(to top, #000000, rgba(0, 0, 0, 0)), linear-gradient(to right, #ffffff, rgba(255, 255, 255, 0))",
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
              style={{
                left: `clamp(9px, ${hsv.s * 100}%, calc(100% - 9px))`,
                top: `clamp(9px, ${(1 - hsv.v) * 100}%, calc(100% - 9px))`,
                backgroundColor: hex,
              }}
            />
          </div>

          <div
            ref={hueRef}
            role="slider"
            tabIndex={0}
            aria-label="Оттенок"
            aria-valuemin={0}
            aria-valuemax={359}
            aria-valuenow={Math.round(hsv.h)}
            aria-valuetext={`${Math.round(hsv.h)}°`}
            onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              updateHue(event.clientX);
            }}
            onPointerMove={(event: ReactPointerEvent<HTMLDivElement>) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                updateHue(event.clientX);
              }
            }}
            onKeyDown={handleHueKey}
            className="relative mt-2.5 h-3.5 w-full cursor-pointer touch-none rounded-full border border-white/10 outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            style={{ background: HUE_GRADIENT }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
              style={{
                left: `clamp(9px, ${(hsv.h / 360) * 100}%, calc(100% - 9px))`,
                backgroundColor: `hsl(${hsv.h} 100% 50%)`,
              }}
            />
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {CHANNELS.map((channel) => (
              <label
                key={channel.key}
                className="flex h-8 items-center gap-1 rounded-lg border border-line bg-[var(--color-field)] pl-2 pr-1.5 transition-colors focus-within:border-accent/60"
              >
                <span className="text-[10px] font-bold text-faint">
                  {channel.label}
                </span>
                <input
                  key={`${channel.key}-${rgb[channel.key]}`}
                  type="text"
                  inputMode="numeric"
                  defaultValue={rgb[channel.key]}
                  maxLength={3}
                  spellCheck={false}
                  aria-label={`${label}: ${channel.label}`}
                  onBlur={(event) =>
                    commitChannel(channel.key, event.currentTarget)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      commitChannel(channel.key, event.currentTarget);
                      event.currentTarget.blur();
                    }
                  }}
                  className="w-full min-w-0 bg-transparent text-[12px] tabular-nums text-ink outline-none"
                />
              </label>
            ))}
          </div>

          <label className="mt-2 flex h-8 items-center gap-1.5 rounded-lg border border-line bg-[var(--color-field)] px-2 transition-colors focus-within:border-accent/60">
            <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-faint">
              Hex
            </span>
            <input
              key={hex}
              type="text"
              defaultValue={displayHex(hex)}
              spellCheck={false}
              maxLength={22}
              aria-label={`${label}: код цвета`}
              onBlur={(event) => commitText(event.currentTarget)}
              onChange={() => {
                if (invalid) {
                  setInvalid(false);
                }
              }}
              onKeyDown={handleTextKey}
              className="w-full min-w-0 bg-transparent text-[12px] font-semibold uppercase tabular-nums tracking-wide text-ink outline-none"
            />
          </label>

          <p
            className={`mt-1 text-[10px] leading-4 ${
              invalid ? "text-[#f0a9b5]" : "text-faint"
            }`}
          >
            {invalid
              ? "Не распознал код. Примеры: #ff9a3f, 255, 154, 63."
              : "Вставьте HEX или RGB: #ff9a3f, 255, 154, 63."}
          </p>

          <div className="mt-2.5 border-t border-line/50 pt-2.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-faint">
              Палитра
            </span>

            <div className="mt-1.5 grid grid-cols-9 gap-1">
              {swatches.map((swatch) => {
                const preset = normalizeHex(swatch) ?? swatch;
                const active = preset === activePreset;

                return (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => commit(preset)}
                    aria-label={displayHex(preset)}
                    aria-pressed={active}
                    title={displayHex(preset)}
                    className={`relative h-5 w-full rounded-md border transition-transform hover:scale-110 ${
                      active
                        ? "border-white ring-1 ring-white/60"
                        : "border-white/10"
                    }`}
                    style={{ backgroundColor: preset }}
                  >
                    {active ? (
                      <CheckIcon
                        size={11}
                        strokeWidth={3}
                        className="absolute inset-0 m-auto text-white mix-blend-difference"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
