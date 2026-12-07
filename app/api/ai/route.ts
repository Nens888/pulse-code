import { getCurrentUser } from "@/lib/auth";
import {
  AI_MAX_HISTORY_CHARS,
  AI_MAX_HISTORY_MESSAGES,
  AI_MAX_INPUT_CHARS,
  AI_MAX_SAVED_CHARS,
  AiServiceError,
  createGeminiTextStream,
  isAiConfigured,
  type AiChatTurn,
} from "@/lib/ai";
import { requestGeminiReply } from "@/lib/gemini";

export const maxDuration = 60;

function jsonError(message: string, status: number) {
  return Response.json(
    { error: message },
    { status, headers: { "cache-control": "no-store" } },
  );
}

function readHistory(payload: unknown): AiChatTurn[] | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const raw = (payload as { messages?: unknown }).messages;

  if (!Array.isArray(raw) || raw.length === 0) {
    return null;
  }

  const turns: AiChatTurn[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const { role, content } = item as { role?: unknown; content?: unknown };

    if (
      (role !== "user" && role !== "assistant") ||
      typeof content !== "string"
    ) {
      continue;
    }

    const text = content.trim();
    const limit = role === "user" ? AI_MAX_INPUT_CHARS : AI_MAX_SAVED_CHARS;

    if (!text || text.length > limit) {
      continue;
    }

    turns.push({ role, content: text });
  }

  const history = turns.slice(-AI_MAX_HISTORY_MESSAGES);
  const limited: AiChatTurn[] = [];
  let total = 0;

  for (let index = history.length - 1; index >= 0; index -= 1) {
    const turn = history[index];

    if (total + turn.content.length > AI_MAX_HISTORY_CHARS) {
      break;
    }

    limited.unshift(turn);
    total += turn.content.length;
  }

  if (limited.length === 0 || limited[limited.length - 1].role !== "user") {
    return null;
  }

  return limited;
}

/** Потоковый ответ Pulse AI. Ключ Gemini остаётся на сервере. */
export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return jsonError("Войдите, чтобы пользоваться Pulse AI.", 401);
  }

  if (!isAiConfigured()) {
    return jsonError(
      "Pulse AI не настроен: добавьте GEMINI_API_KEY в .env.local и перезапустите сервер.",
      503,
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return jsonError("Некорректный запрос.", 400);
  }

  const history = readHistory(payload);

  if (!history) {
    return jsonError("Напишите сообщение, на которое нужно ответить.", 400);
  }

  if (request.signal.aborted) {
    return jsonError("Запрос отменён.", 499);
  }

  try {
    const upstream = await requestGeminiReply(history, request.signal);
    const stream = createGeminiTextStream(upstream);

    return new Response(stream, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store, no-transform",
        "x-accel-buffering": "no",
      },
    });
  } catch (error) {
    if (error instanceof AiServiceError) {
      return jsonError(error.message, error.status);
    }

    if (request.signal.aborted) {
      return jsonError("Запрос отменён.", 499);
    }

    console.error("[pulse-ai] route failed", error);
    return jsonError("Не удалось получить ответ. Попробуйте ещё раз.", 502);
  }
}
