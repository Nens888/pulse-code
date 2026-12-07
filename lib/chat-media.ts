export const CHAT_MEDIA_BUCKET = "chat-media";

export const CHAT_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const CHAT_VIDEO_MAX_BYTES = 25 * 1024 * 1024;

export type ChatAttachmentType = "image" | "video";

export const CHAT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const CHAT_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export const CHAT_MEDIA_ACCEPT = [...CHAT_IMAGE_TYPES, ...CHAT_VIDEO_TYPES].join(
  ",",
);

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

export function attachmentTypeFor(mime: string): ChatAttachmentType | null {
  if ((CHAT_IMAGE_TYPES as readonly string[]).includes(mime)) {
    return "image";
  }

  if ((CHAT_VIDEO_TYPES as readonly string[]).includes(mime)) {
    return "video";
  }

  return null;
}

export function extensionForMime(mime: string): string | null {
  return MIME_EXTENSIONS[mime] ?? null;
}

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov"]);

/** Тип вложения по расширению пути — проверяем его на сервере. */
export function attachmentTypeForPath(path: string): ChatAttachmentType | null {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";

  if (IMAGE_EXTENSIONS.has(extension)) {
    return "image";
  }

  return VIDEO_EXTENSIONS.has(extension) ? "video" : null;
}

export function maxBytesFor(type: ChatAttachmentType): number {
  return type === "image" ? CHAT_IMAGE_MAX_BYTES : CHAT_VIDEO_MAX_BYTES;
}

export function attachmentLimitLabel(type: ChatAttachmentType): string {
  return type === "image" ? "8 МБ" : "25 МБ";
}
