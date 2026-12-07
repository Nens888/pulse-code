"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ImageLightbox } from "./image-lightbox";

const MAX_TILES = 4;

/**
 * Пропорции одного фото ограничены разумными рамками: совсем узкие и совсем
 * широкие кадры не растягивают пост на весь экран, а вписываются в плашку.
 */
const MIN_RATIO = 0.7;
const MAX_RATIO = 2.2;
const FALLBACK_RATIO = 1.5;

function clampRatio(value: number) {
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, value));
}

export function PostMedia({
  urls,
  sizes,
  unoptimized = false,
  className = "",
  overlay,
  alt,
  expandable = false,
}: {
  urls: string[];
  sizes?: string;
  unoptimized?: boolean;
  className?: string;
  overlay?: (index: number) => ReactNode;
  alt?: string;
  expandable?: boolean;
}) {
  const visible = urls.slice(0, MAX_TILES);
  const single = visible.length === 1;
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [lightbox, setLightbox] = useState<{ url: string; alt: string } | null>(
    null,
  );
  const sizesAttr =
    sizes ??
    (single
      ? "(min-width: 1024px) 620px, 100vw"
      : "(min-width: 1024px) 310px, 50vw");

  function noteRatio(url: string, image: HTMLImageElement) {
    if (!single || !image.naturalWidth || !image.naturalHeight) {
      return;
    }

    const ratio = clampRatio(image.naturalWidth / image.naturalHeight);

    setRatios((current) =>
      current[url] === ratio ? current : { ...current, [url]: ratio },
    );
  }

  return (
    <>
      <div
        className={`grid overflow-hidden rounded-2xl border border-line/60 bg-[var(--color-field)] ${
          single ? "grid-cols-1" : "grid-cols-2 gap-0.5"
        } ${className}`}
      >
        {visible.map((url, index) => {
          const imageAlt = alt ?? `Вложение ${index + 1} к посту`;

          return (
            <span
              key={url}
              style={
                single
                  ? { aspectRatio: String(ratios[url] ?? FALLBACK_RATIO) }
                  : undefined
              }
              className={`relative block overflow-hidden bg-[var(--color-field)] ${
                single ? "" : "aspect-square"
              }`}
            >
              <Image
                src={url}
                alt={imageAlt}
                fill
                sizes={sizesAttr}
                unoptimized={unoptimized}
                onLoad={
                  single
                    ? (event) => noteRatio(url, event.currentTarget)
                    : undefined
                }
                className={single ? "object-contain" : "object-cover"}
              />

              {expandable ? (
                <button
                  type="button"
                  onClick={() => setLightbox({ url, alt: imageAlt })}
                  aria-label="Открыть изображение"
                  className="absolute inset-0 z-[1] cursor-zoom-in"
                />
              ) : null}

              {overlay?.(index)}
            </span>
          );
        })}
      </div>

      {lightbox ? (
        <ImageLightbox
          url={lightbox.url}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      ) : null}
    </>
  );
}
