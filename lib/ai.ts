export const AI_DEFAULT_TITLE = "Новый диалог";

/** Ограничения на один запрос и на историю, которую отправляем в Gemini. */
export const AI_MAX_INPUT_CHARS = 8000;
export const AI_MAX_HISTORY_MESSAGES = 40;
export const AI_MAX_HISTORY_CHARS = 60_000;
export const AI_MAX_SAVED_CHARS = 30_000;

export type AiRole = "user" | "assistant";

export type AiChatTurn = {
  role: AiRole;
  content: string;
};

export type AiMessage = {
  id: string;
  role: AiRole;
  content: string;
  createdAt: string;
};

export type AiConversation = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type AiConversationView = {
  conversation: AiConversation;
  messages: AiMessage[];
};

export function isAiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export class AiServiceError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "AiServiceError";
    this.status = status;
  }
}

/** Склеивает подряд идущие реплики одной роли — Gemini ждёт чередование. */
export function toGeminiContents(turns: AiChatTurn[]) {
  const merged: AiChatTurn[] = [];

  for (const turn of turns) {
    const content = turn.content.trim();

    if (!content) {
      continue;
    }

    const last = merged[merged.length - 1];

    if (last && last.role === turn.role) {
      last.content = `${last.content}\n\n${content}`;
    } else {
      merged.push({ role: turn.role, content });
    }
  }

  while (merged.length > 0 && merged[0].role !== "user") {
    merged.shift();
  }

  return merged.map((turn) => ({
    role: turn.role === "assistant" ? "model" : "user",
    parts: [{ text: turn.content }],
  }));
}

/** Понятный текст для сетевых сбоев, которые видит пользователь. */
export function networkFailureMessage(
  cause: string | undefined,
  proxy: string | null,
  hosted = false,
) {
  if (proxy) {
    let host = "прокси";

    try {
      host = new URL(proxy).host || host;
    } catch {
      // Некорректный адрес — оставляем общее название.
    }

    return `Не удалось пройти через прокси ${host} к Gemini. Проверьте, что он запущен, и значение GEMINI_PROXY.`;
  }

  if (hosted) {
    return "Gemini недоступен из облака. Проверьте сетевые настройки деплоя и значение GEMINI_PROXY.";
  }

  if (cause === "ENOTFOUND" || cause === "ENOENT" || cause === "EAI_AGAIN") {
    return "Домен Gemini не находится в вашей сети. Включите VPN или укажите прокси в GEMINI_PROXY.";
  }

  return "Не удалось связаться с Gemini. Проверьте интернет и попробуйте ещё раз.";
}

type GeminiChunk = {
  error?: { message?: string };
  promptFeedback?: { blockReason?: string };
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    finishReason?: string;
  }>;
};

const BLOCKED_MESSAGE =
  "Не могу ответить на этот запрос: сработали фильтры безопасности Gemini.";

/**
 * Разбирает SSE-поток Gemini и отдаёт наружу только текст ответа.
 * Клиент не должен знать формат события — он читает обычный текст.
 */
export function createGeminiTextStream(
  source: ReadableStream<Uint8Array>,
): ReadableStream<Uint8Array> {
  const reader = source.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  let finished = false;
  let blocked = false;

  function consumeLines(flush: boolean) {
    const lines = buffer.split("\n");
    buffer = flush ? "" : (lines.pop() ?? "");
    let text = "";

    for (const line of lines) {
      const trimmed = line.trim();

      if (!trimmed.startsWith("data:")) {
        continue;
      }

      const payload = trimmed.slice(5).trim();

      if (!payload || payload === "[DONE]") {
        continue;
      }

      let parsed: GeminiChunk;

      try {
        parsed = JSON.parse(payload) as GeminiChunk;
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new AiServiceError(
          "Gemini вернул ошибку во время ответа. Попробуйте ещё раз.",
        );
      }

      if (parsed.promptFeedback?.blockReason && !blocked) {
        blocked = true;
        text += BLOCKED_MESSAGE;
        continue;
      }

      const candidate = parsed.candidates?.[0];
      const finishReason = candidate?.finishReason;

      if (
        !blocked &&
        (finishReason === "SAFETY" ||
          finishReason === "RECITATION" ||
          finishReason === "PROHIBITED_CONTENT")
      ) {
        blocked = true;
        text += BLOCKED_MESSAGE;
        continue;
      }

      for (const part of candidate?.content?.parts ?? []) {
        if (!part.thought && typeof part.text === "string") {
          text += part.text;
        }
      }
    }

    return text;
  }

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (finished) {
        return;
      }

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          const tail = consumeLines(true);

          if (tail) {
            controller.enqueue(encoder.encode(tail));
          }

          finished = true;
          controller.close();
          return;
        }

        buffer += decoder.decode(value, { stream: true });
        const text = consumeLines(false);

        if (text) {
          controller.enqueue(encoder.encode(text));
          return;
        }
      }
    },
    cancel(reason) {
      finished = true;
      return reader.cancel(reason);
    },
  });
}
