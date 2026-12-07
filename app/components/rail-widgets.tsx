"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { GripIcon, MinusIcon, PlusIcon } from "./icons";
import { updateUiSettings, useUiProfile } from "./ui-settings-store";

export type RailWidget = {
  id: string;
  label: string;
  node: ReactNode;
};

const SCALE_MIN = 0.85;
const SCALE_MAX = 1.2;
const SCALE_STEP = 0.05;

function orderWidgets(widgets: RailWidget[], order: string[]): RailWidget[] {
  const rest = new Map(widgets.map((widget) => [widget.id, widget]));
  const ordered: RailWidget[] = [];

  for (const id of order) {
    const widget = rest.get(id);

    if (widget) {
      ordered.push(widget);
      rest.delete(id);
    }
  }

  for (const widget of rest.values()) {
    ordered.push(widget);
  }

  return ordered;
}

function clampScale(value: number): number {
  return Math.min(
    SCALE_MAX,
    Math.max(SCALE_MIN, Math.round(value * 100) / 100),
  );
}

/**
 * Правая колонка. Когда интерфейс «закреплён» (по умолчанию) — обычный
 * вертикальный список. Когда закрепление снято, у каждой плашки появляется
 * ручка для перетаскивания и кнопки масштаба.
 */
export function RailWidgets({ widgets }: { widgets: RailWidget[] }) {
  const profile = useUiProfile();
  const { locked, railOrder, railScale } = profile.settings;

  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const ordered = orderWidgets(widgets, railOrder);

  function update(partial: Partial<typeof profile.settings>) {
    updateUiSettings(partial);
  }

  function reorder(sourceId: string, targetId: string) {
    if (sourceId === targetId) {
      return;
    }

    const ids = ordered.map((widget) => widget.id);
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetId);

    if (from < 0 || to < 0) {
      return;
    }

    ids.splice(from, 1);
    ids.splice(to, 0, sourceId);
    update({ railOrder: ids });
  }

  function shift(id: string, delta: number) {
    const ids = ordered.map((widget) => widget.id);
    const from = ids.indexOf(id);
    const to = from + delta;

    if (from < 0 || to < 0 || to >= ids.length) {
      return;
    }

    ids.splice(from, 1);
    ids.splice(to, 0, id);
    update({ railOrder: ids });
  }

  function scaleBy(id: string, delta: number) {
    const next = clampScale((railScale[id] ?? 1) + delta);
    update({ railScale: { ...railScale, [id]: next } });
  }

  function handleDragStart(event: DragEvent<HTMLElement>, id: string) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);

    const card = cardRefs.current[id];

    if (card) {
      event.dataTransfer.setDragImage(card, 24, 24);
    }

    setDragId(id);
  }

  return (
    <div className={`flex flex-col ${locked ? "gap-3.5" : "gap-2.5"}`}>
      {ordered.map((widget) => {
        const scale = railScale[widget.id] ?? 1;
        const dragging = dragId === widget.id;

        return (
          <div
            key={widget.id}
            ref={(node) => {
              cardRefs.current[widget.id] = node;
            }}
            style={{ zoom: scale, width: `${100 / scale}%` }}
            onDragOver={(event) => {
              if (!locked && dragId) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setOverId(widget.id);
              }
            }}
            onDragLeave={() => {
              setOverId((current) =>
                current === widget.id ? null : current,
              );
            }}
            onDrop={(event) => {
              if (!locked && dragId) {
                event.preventDefault();
                reorder(dragId, widget.id);
              }

              setDragId(null);
              setOverId(null);
            }}
            className={`rounded-[22px] ${
              locked ? "" : "border border-dashed border-accent/35 p-1.5"
            } ${dragging ? "opacity-45" : ""} ${
              overId === widget.id && !dragging
                ? "shadow-[0_0_0_1px_var(--accent-glow)]"
                : ""
            }`}
          >
            {locked ? null : (
              <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    role="button"
                    tabIndex={0}
                    draggable
                    aria-label={`Перетащить «${widget.label}»`}
                    title="Перетащите, чтобы поменять порядок. Стрелки — тоже работают."
                    onDragStart={(event) => handleDragStart(event, widget.id)}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverId(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowUp") {
                        event.preventDefault();
                        shift(widget.id, -1);
                      }

                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        shift(widget.id, 1);
                      }
                    }}
                    className="grid h-6 w-6 cursor-grab place-items-center rounded-md text-accent/80 transition-colors hover:bg-accent/10 focus:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 active:cursor-grabbing"
                  >
                    <GripIcon size={13} />
                  </span>
                  <span className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                    {widget.label}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => scaleBy(widget.id, -SCALE_STEP)}
                    disabled={scale <= SCALE_MIN + 0.001}
                    aria-label={`Уменьшить «${widget.label}»`}
                    className="grid h-6 w-6 place-items-center rounded-md text-soft transition-colors hover:bg-white/[0.06] hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent"
                  >
                    <MinusIcon size={13} />
                  </button>
                  <span className="w-9 text-center text-[10.5px] tabular-nums text-soft">
                    {Math.round(scale * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => scaleBy(widget.id, SCALE_STEP)}
                    disabled={scale >= SCALE_MAX - 0.001}
                    aria-label={`Увеличить «${widget.label}»`}
                    className="grid h-6 w-6 place-items-center rounded-md text-soft transition-colors hover:bg-white/[0.06] hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent"
                  >
                    <PlusIcon size={13} />
                  </button>
                </span>
              </div>
            )}

            {widget.node}
          </div>
        );
      })}
    </div>
  );
}
