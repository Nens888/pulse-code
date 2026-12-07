"use client";

import Image from "next/image";
import { useEffect } from "react";
import { CloseIcon } from "./icons";
import { Portal } from "./portal";

/** Полноэкранный просмотр фото поверх страницы, без перехода по ссылке. */
export function ImageLightbox({
  url,
  alt = "Изображение",
  onClose,
}: {
  url: string;
  alt?: string;
  onClose: () => void;
}) {
  useEffect(() => {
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
  }, [onClose]);

  return (
    <Portal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={alt}
        onClick={onClose}
        className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm sm:p-8"
      >
      <button
        type="button"
        onClick={onClose}
        aria-label="Закрыть просмотр"
        className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white/90 transition-colors hover:bg-white/20 hover:text-white"
      >
        <CloseIcon size={18} />
      </button>

      <div
        onClick={(event) => event.stopPropagation()}
        className="relative h-[86vh] w-[92vw] max-w-[1400px]"
      >
        <Image
          src={url}
          alt={alt}
          fill
          sizes="92vw"
          unoptimized
          className="object-contain"
        />
      </div>
    </div>
    </Portal>
  );
}
