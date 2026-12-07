/**
 * Подпись сообщения для превью. Живёт отдельно от `lib/chats.ts`, потому что
 * этот файл импортируют и клиентские компоненты: серверный модуль чатов тянет
 * `next/headers` и не собирается в браузере.
 */
export function messagePreview(
  content: string,
  attachmentType?: "image" | "video" | null,
): string {
  const text = content.trim();

  if (text) {
    return text;
  }

  if (attachmentType === "video") {
    return "Видео";
  }

  return attachmentType === "image" ? "Фото" : "";
}
