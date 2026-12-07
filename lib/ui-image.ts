/**
 * Подготовка фоновой картинки: уменьшаем длинную сторону и сжимаем в JPEG,
 * чтобы data URL спокойно помещался в localStorage вместе с остальными
 * настройками и слотами тем.
 */

export const UI_IMAGE_MAX_SIDE = 1440;
export const UI_IMAGE_MAX_BYTES = 420_000;

function canvasToUrl(canvas: HTMLCanvasElement): string {
  let quality = 0.8;
  let url = canvas.toDataURL("image/jpeg", quality);

  while (url.length > UI_IMAGE_MAX_BYTES && quality > 0.42) {
    quality -= 0.08;
    url = canvas.toDataURL("image/jpeg", quality);
  }

  return url;
}

export async function imageFileToBackground(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Выберите файл изображения.");
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new Error("Файл больше 20 МБ — выберите картинку поменьше.");
  }

  const objectUrl = URL.createObjectURL(file);
  const image = new Image();

  image.src = objectUrl;

  try {
    await image.decode();
  } catch {
    URL.revokeObjectURL(objectUrl);
    throw new Error("Не удалось прочитать изображение. Попробуйте другой файл.");
  }

  try {
    const scale = Math.min(
      1,
      UI_IMAGE_MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Браузер не смог обработать картинку.");
    }

    context.drawImage(image, 0, 0, width, height);

    return canvasToUrl(canvas);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
