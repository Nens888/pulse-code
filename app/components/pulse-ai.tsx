"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  appendAiMessage,
  deleteAiConversation,
  getAiConversation,
  startAiConversation,
} from "@/app/actions/ai";
import {
  AI_DEFAULT_TITLE,
  AI_MAX_HISTORY_MESSAGES,
  AI_MAX_INPUT_CHARS,
  AI_MAX_SAVED_CHARS,
  type AiChatTurn,
  type AiConversation,
  type AiMessage,
} from "@/lib/ai";
import { parseAiTheme, stripAiThemeBlocks } from "@/lib/ai-theme";
import { formatRelativeTime } from "@/lib/format";
import { AiThemeCard } from "./ai-theme-card";
import { Portal } from "./portal";
import {
  AiIcon,
  CloseIcon,
  CopyIcon,
  MenuIcon,
  PlusIcon,
  SendIcon,
  StopIcon,
  TranslateIcon,
  TrashIcon,
} from "./icons";

const CREATE_ERROR =
  "Не удалось создать диалог. Проверьте, что миграция базы данных применена.";
const SAVE_ERROR = "Не удалось сохранить сообщение. Попробуйте ещё раз.";
const STREAM_ERROR = "Соединение с Pulse AI прервалось. Попробуйте ещё раз.";

const SUGGESTIONS = [
  {
    icon: "🌐",
    label: "Перевести сообщение",
    prompt: "Переведи на английский: «Привет! Как дела?»",
  },
  {
    icon: "💡",
    label: "Объяснить простыми словами",
    prompt: "Объясни простыми словами, как работает квантовая запутанность.",
  },
  {
    icon: "✍️",
    label: "Идеи для поста",
    prompt: "Придумай 5 идей для поста в Pulse на осеннюю тему.",
  },
  {
    icon: "🗓",
    label: "Составить план",
    prompt: "Помоги составить план на неделю: учёба, работа и отдых.",
  },
  {
    icon: "🎨",
    label: "Тема на свой вкус",
    prompt: "Придумай и создай красивую тему для Pulse на свой вкус.",
  },
  {
    icon: "🌙",
    label: "Тема по настроению",
    prompt: "Создай для Pulse спокойную ночную тему в синих тонах.",
  },
];

export function PulseAi({
  configured,
  initialConversations,
  initialConversationId,
  initialMessages,
}: {
  configured: boolean;
  initialConversations: AiConversation[];
  initialConversationId: string | null;
  initialMessages: AiMessage[];
}) {
  const [conversations, setConversations] =
    useState<AiConversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(
    initialConversationId,
  );
  const [messages, setMessages] = useState<AiMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stickRef = useRef(true);
  const copiedTimer = useRef<number | null>(null);

  const activeConversation = conversations.find((item) => item.id === activeId);

  useEffect(() => {
    if (!stickRef.current) {
      return;
    }

    const element = scrollRef.current;

    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages, streamText, loadingId]);

  useEffect(() => {
    if (!sidebarOpen) {
      return;
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    }

    window.addEventListener("keydown", handleKey);

    return () => window.removeEventListener("keydown", handleKey);
  }, [sidebarOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();

      if (copiedTimer.current) {
        window.clearTimeout(copiedTimer.current);
      }
    };
  }, []);

  function touchConversation(id: string) {
    const now = new Date().toISOString();

    setConversations((current) =>
      current
        .map((item) =>
          item.id === id ? { ...item, updatedAt: now } : item,
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  }

  function handleScroll(event: React.UIEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    stickRef.current =
      element.scrollHeight - element.scrollTop - element.clientHeight < 80;
  }

  function resizeComposer() {
    const element = textareaRef.current;

    if (!element) {
      return;
    }

    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 168)}px`;
  }

  function resetComposer() {
    if (textareaRef.current) {
      textareaRef.current.style.height = "";
    }
  }

  function handleDraftChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    setDraft(event.target.value);
    resizeComposer();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(draft);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(draft);
  }

  function stopStreaming() {
    abortRef.current?.abort();
  }

  async function send(raw: string, titleOverride?: string) {
    const text = raw.trim();

    if (!text || streaming || !configured) {
      return;
    }

    if (text.length > AI_MAX_INPUT_CHARS) {
      setError(`Слишком длинное сообщение: максимум ${AI_MAX_INPUT_CHARS} символов.`);
      return;
    }

    setDraft("");
    setError(null);
    setNotice(null);
    setStreaming(true);
    setStreamText("");
    stickRef.current = true;
    resetComposer();

    const optimistic: AiMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    const history: AiChatTurn[] = [...messages, optimistic]
      .slice(-AI_MAX_HISTORY_MESSAGES)
      .map((message) => ({
        role: message.role,
        content:
          message.role === "assistant"
            ? stripAiThemeBlocks(message.content)
            : message.content,
      }));

    let conversationId = activeId;
    let controller: AbortController | null = null;
    let full = "";
    let requestFailed = false;

    try {
      if (!conversationId) {
        const conversation = await startAiConversation(
          titleOverride ?? makeTitle(text),
        );

        if (!conversation) {
          setError(CREATE_ERROR);
          return;
        }

        conversationId = conversation.id;
        setConversations((current) => [conversation, ...current]);
        setActiveId(conversation.id);
      }

      setMessages((current) => [...current, optimistic]);

      const saved = await appendAiMessage(conversationId, "user", text);

      if (!saved) {
        setMessages((current) =>
          current.filter((message) => message.id !== optimistic.id),
        );
        setError(SAVE_ERROR);
        return;
      }

      setMessages((current) =>
        current.map((message) =>
          message.id === optimistic.id ? saved : message,
        ),
      );
      touchConversation(conversationId);

      controller = new AbortController();
      abortRef.current = controller;

      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;

        setError(data?.error ?? "Не удалось получить ответ. Попробуйте ещё раз.");
        requestFailed = true;
        return;
      }

      const body = response.body;

      if (!body) {
        throw new Error("empty response body");
      }

      const reader = body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        full += decoder.decode(value, { stream: true });
        setStreamText(full);
      }

      full += decoder.decode();
      setStreamText(full);
    } catch {
      if (!controller?.signal.aborted) {
        setError(STREAM_ERROR);
        requestFailed = true;
      }
    } finally {
      const finalText = full.trim().slice(0, AI_MAX_SAVED_CHARS);

      if (conversationId && finalText) {
        const assistant = await appendAiMessage(
          conversationId,
          "assistant",
          finalText,
        );

        if (assistant) {
          setMessages((current) => [...current, assistant]);
          touchConversation(conversationId);
        } else if (!requestFailed) {
          setError("Ответ получен, но не сохранился. Попробуйте ещё раз.");
        }
      }

      setStreaming(false);
      setStreamText("");
      abortRef.current = null;
    }
  }

  async function selectConversation(id: string) {
    if (streaming) {
      return;
    }

    setSidebarOpen(false);

    if (id === activeId) {
      return;
    }

    setLoadingId(id);
    setError(null);
    setNotice(null);

    const view = await getAiConversation(id);

    setLoadingId(null);

    if (!view) {
      setError("Не удалось открыть диалог. Попробуйте ещё раз.");
      return;
    }

    stickRef.current = true;
    setActiveId(id);
    setMessages(view.messages);
    setStreamText("");
  }

  function newChat() {
    if (streaming) {
      return;
    }

    setSidebarOpen(false);
    setActiveId(null);
    setMessages([]);
    setDraft("");
    setError(null);
    setNotice(null);
    setStreamText("");
    stickRef.current = true;
    resetComposer();
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  async function removeConversation(id: string) {
    if (streaming || loadingId) {
      return;
    }

    if (
      !window.confirm(
        "Удалить этот диалог? Все сообщения исчезнут безвозвратно.",
      )
    ) {
      return;
    }

    const deleted = await deleteAiConversation(id);

    if (!deleted) {
      setError("Не удалось удалить диалог. Попробуйте ещё раз.");
      return;
    }

    setConversations((current) =>
      current.filter((item) => item.id !== id),
    );

    if (activeId === id) {
      setActiveId(null);
      setMessages([]);
      setStreamText("");
      setError(null);
      setNotice(null);
    }
  }

  async function copyMessage(message: AiMessage) {
    const text =
      message.role === "assistant"
        ? stripAiThemeBlocks(message.content)
        : message.content;

    if (!text) {
      setNotice("В этом ответе только тема оформления — её можно применить кнопкой.");
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(message.id);
      setNotice(null);

      if (copiedTimer.current) {
        window.clearTimeout(copiedTimer.current);
      }

      copiedTimer.current = window.setTimeout(() => {
        setCopiedId(null);
      }, 1800);
    } catch {
      setNotice("Браузер не дал скопировать текст. Выделите его вручную.");
    }
  }

  function translateMessage(message: AiMessage) {
    if (streaming) {
      return;
    }

    const source =
      message.role === "assistant"
        ? stripAiThemeBlocks(message.content)
        : message.content;

    if (!source) {
      setNotice("В этом ответе только тема оформления — переводить нечего.");
      return;
    }

    const clipped =
      source.length > 5000 ? `${source.slice(0, 5000)}…` : source;
    const prompt = [
      "Переведи следующий текст. Если он на русском — на английский, иначе — на русский.",
      "Верни только перевод, без комментариев.",
      "",
      clipped,
    ].join("\n");

    void send(prompt, `Перевод: ${makeTitle(source)}`);
  }

  const showEmpty = messages.length === 0 && !streaming;

  return (
    <section className="ui-surface relative overflow-hidden rounded-[24px] border border-line/70 bg-card/80">
      <div className="flex h-[calc(100dvh-170px)] min-h-[320px] lg:h-[calc(100dvh-130px)]">
        <aside className="hidden w-[228px] shrink-0 flex-col border-r border-line/60 md:flex">
          <ConversationList
            conversations={conversations}
            activeId={activeId}
            loadingId={loadingId}
            busy={streaming}
            onNew={newChat}
            onSelect={selectConversation}
            onDelete={removeConversation}
          />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center gap-2.5 border-b border-line/60 px-3 py-2.5 sm:px-4">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Список диалогов"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line/70 bg-[var(--color-field)]/60 text-muted transition-colors hover:border-accent/40 hover:text-accent md:hidden"
            >
              <MenuIcon size={18} />
            </button>

            <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-accent),var(--color-pumpkin))] text-[var(--color-accent-ink)] shadow-[0_0_24px_-6px_var(--accent-glow)]">
              <AiIcon size={19} />
            </span>

            <div className="min-w-0 flex-1">
              <h1 className="flex items-center gap-2 font-display text-[21px] font-semibold leading-none text-ink">
                Pulse AI
                <span className="rounded-full border border-line/70 bg-card/70 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-faint">
                  Flash
                </span>
              </h1>
              <p className="mt-1 truncate text-[11px] text-muted">
                {activeConversation?.title ??
                  "Вопросы, переводы и идеи — в одном месте"}
              </p>
            </div>

            <button
              type="button"
              onClick={newChat}
              disabled={streaming}
              aria-label="Новый диалог"
              title="Новый диалог"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line/70 bg-[var(--color-field)]/60 text-muted transition-colors hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 md:hidden"
            >
              <PlusIcon size={17} />
            </button>
          </header>

          <div
            ref={scrollRef}
            onScroll={handleScroll}
            aria-busy={streaming}
            className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5"
          >
            {showEmpty ? (
              <AiEmptyState
                configured={configured}
                onPick={(prompt, label) => void send(prompt, label)}
              />
            ) : (
              <div className="flex flex-col gap-4">
                {messages.map((message) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    copied={copiedId === message.id}
                    busy={streaming}
                    onCopy={copyMessage}
                    onTranslate={translateMessage}
                  />
                ))}

                {streaming ? (
                  <StreamingBubble text={streamText} />
                ) : null}

                {loadingId && loadingId !== activeId ? (
                  <p className="px-1 text-[11px] text-faint">Загружаю диалог…</p>
                ) : null}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-line/60 bg-[var(--color-field)]/70 px-3 py-2.5 sm:px-4"
          >
            {error ? (
              <p
                role="alert"
                className="mb-1.5 rounded-xl border border-[#8d2940]/40 bg-[#8d2940]/15 px-2.5 py-1.5 text-[11.5px] leading-4 text-[#f0a9b5]"
              >
                {error}
              </p>
            ) : null}
            {notice ? (
              <p className="mb-1.5 px-1 text-[11.5px] leading-4 text-muted">
                {notice}
              </p>
            ) : null}

            <div
              className={`rounded-[20px] border bg-[var(--color-elevated)]/70 p-1.5 transition-colors ${
                configured
                  ? "border-line/70 focus-within:border-accent/45"
                  : "border-line/40 opacity-70"
              }`}
            >
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={handleDraftChange}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={AI_MAX_INPUT_CHARS}
                disabled={!configured}
                placeholder={
                  configured
                    ? "Спросите Pulse AI или попросите перевести…"
                    : "Pulse AI не подключён"
                }
                aria-label="Сообщение для Pulse AI"
                className="max-h-[168px] min-h-[42px] w-full resize-none bg-transparent px-2.5 py-2 text-[13.5px] leading-5 text-ink outline-none placeholder:text-faint disabled:cursor-not-allowed"
              />

              <div className="flex items-center justify-between gap-2 px-0.5 pb-0.5">
                <p className="hidden pl-1.5 text-[10px] text-faint sm:block">
                  Enter — отправить, Shift + Enter — перенос строки
                </p>
                <span className="pl-1.5 text-[10px] text-faint sm:hidden">
                  {draft.length > 0 ? `${draft.length}/${AI_MAX_INPUT_CHARS}` : ""}
                </span>

                {streaming ? (
                  <button
                    type="button"
                    onClick={stopStreaming}
                    className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line/70 bg-[var(--color-field)] px-3 text-[11.5px] font-semibold text-soft transition-colors hover:border-[#f0a9b5]/40 hover:text-[#f0a9b5]"
                  >
                    <StopIcon size={13} />
                    Остановить
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!configured || !draft.trim()}
                    aria-label="Отправить сообщение"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <SendIcon size={17} />
                  </button>
                )}
              </div>
            </div>

            {!configured ? (
              <p className="mt-1.5 px-1 text-[10.5px] leading-4 text-faint">
                Добавьте GEMINI_API_KEY в .env.local и перезапустите сервер.
              </p>
            ) : null}
          </form>
        </div>
      </div>

      {sidebarOpen ? (
        <Portal>
          <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Закрыть список диалогов"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <div className="absolute inset-y-0 left-0 flex w-[286px] max-w-[86vw] flex-col border-r border-line/70 bg-panel shadow-[24px_0_60px_-20px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between border-b border-line/60 px-3 py-2.5">
              <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                <AiIcon size={16} className="text-accent" />
                Pulse AI
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Закрыть"
                className="grid h-8 w-8 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-ink"
              >
                <CloseIcon size={17} />
              </button>
            </div>

            <div className="min-h-0 flex-1">
              <ConversationList
                conversations={conversations}
                activeId={activeId}
                loadingId={loadingId}
                busy={streaming}
                onNew={newChat}
                onSelect={selectConversation}
                onDelete={removeConversation}
              />
            </div>
          </div>
        </div>
        </Portal>
      ) : null}
    </section>
  );
}

function ConversationList({
  conversations,
  activeId,
  loadingId,
  busy,
  onNew,
  onSelect,
  onDelete,
}: {
  conversations: AiConversation[];
  activeId: string | null;
  loadingId: string | null;
  busy: boolean;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-2.5 pb-2 pt-3">
        <button
          type="button"
          onClick={onNew}
          disabled={busy}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-line/70 bg-[var(--color-field)]/70 text-[12.5px] font-semibold text-soft transition-colors hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PlusIcon size={15} />
          Новый диалог
        </button>
      </div>

      <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-faint">
        История
      </p>

      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2">
        {conversations.length === 0 ? (
          <p className="px-2 py-3 text-[11.5px] leading-4 text-faint">
            Здесь появятся ваши диалоги с Pulse AI.
          </p>
        ) : (
          <div className="flex flex-col gap-0.5">
            {conversations.map((conversation) => {
              const active = conversation.id === activeId;
              const loading = conversation.id === loadingId;

              return (
                <div key={conversation.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelect(conversation.id)}
                    disabled={busy || Boolean(loadingId)}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-start gap-2 rounded-xl py-2 pl-2.5 pr-8 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      active
                        ? "bg-active text-ink"
                        : "text-muted hover:bg-white/[0.04] hover:text-ink"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                        active
                          ? "bg-accent/15 text-accent"
                          : "bg-white/[0.04] text-faint"
                      } ${loading ? "animate-pulse" : ""}`}
                    >
                      <AiIcon size={13} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium leading-4">
                        {conversation.title}
                      </span>
                      <span className="mt-0.5 block text-[10.5px] text-faint">
                        {loading
                          ? "Загружаю…"
                          : formatRelativeTime(conversation.updatedAt)}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(conversation.id)}
                    disabled={busy}
                    aria-label={`Удалить диалог «${conversation.title}»`}
                    title="Удалить диалог"
                    className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-lg text-faint opacity-100 transition-all hover:bg-[#8d2940]/25 hover:text-[#f0a9b5] focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <TrashIcon size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function AiEmptyState({
  configured,
  onPick,
}: {
  configured: boolean;
  onPick: (prompt: string, label: string) => void;
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-2 py-8 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_25%,var(--color-accent),var(--color-pumpkin))] text-[var(--color-accent-ink)] shadow-[0_0_54px_-10px_var(--accent-glow)]">
        <AiIcon size={30} />
      </span>

      <h2 className="mt-4 font-display text-[27px] font-semibold leading-tight text-ink">
        Чем помочь?
      </h2>
      <p className="mt-1.5 max-w-[390px] text-[12.5px] leading-5 text-muted">
        Спросите о чём угодно, попросите перевести сообщение, помочь с постом
        или создать тему оформления.
      </p>

      {configured ? (
        <div className="mt-5 grid w-full max-w-[470px] gap-2 sm:grid-cols-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              onClick={() => onPick(suggestion.prompt, suggestion.label)}
              className="group flex items-center gap-2.5 rounded-2xl border border-line/70 bg-[var(--color-elevated)]/60 px-3 py-2.5 text-left transition-colors hover:border-accent/40 hover:bg-white/[0.04]"
            >
              <span className="text-[16px] leading-none">{suggestion.icon}</span>
              <span className="text-[12px] font-medium leading-4 text-soft group-hover:text-ink">
                {suggestion.label}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-5 w-full max-w-[440px] rounded-2xl border border-[#f0a9b5]/25 bg-[#8d2940]/10 px-3.5 py-3 text-left">
          <p className="text-[12px] font-semibold text-[#f0a9b5]">
            Нужен ключ Gemini
          </p>
          <p className="mt-1 text-[11.5px] leading-5 text-muted">
            Добавьте{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px] text-accent-soft">
              GEMINI_API_KEY
            </code>{" "}
            в{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px] text-accent-soft">
              .env.local
            </code>{" "}
            и перезапустите сервер. Затем обновите страницу.
          </p>
        </div>
      )}

      <p className="mt-5 max-w-[420px] text-[10.5px] leading-4 text-faint">
        Pulse AI может ошибаться. Проверяйте важные факты.
      </p>
    </div>
  );
}

function MessageBubble({
  message,
  copied,
  busy,
  onCopy,
  onTranslate,
}: {
  message: AiMessage;
  copied: boolean;
  busy: boolean;
  onCopy: (message: AiMessage) => void;
  onTranslate: (message: AiMessage) => void;
}) {
  const mine = message.role === "user";
  const theme = mine ? null : parseAiTheme(message.content);
  const text = mine ? message.content : stripAiThemeBlocks(message.content);

  return (
    <div className={`flex gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine ? (
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
          <AiIcon size={14} />
        </span>
      ) : null}

      <div
        className={`flex min-w-0 max-w-[88%] flex-col sm:max-w-[82%] ${
          mine ? "items-end" : "items-start"
        }`}
      >
        {text ? (
          <div
            className={`max-w-full rounded-2xl px-3.5 py-2.5 ${
              mine
                ? "rounded-br-md bg-accent/90 text-[var(--color-accent-ink)]"
                : "rounded-bl-md border border-line/70 bg-[var(--color-elevated)] text-[var(--color-soft)]"
            }`}
          >
            {mine ? (
              <p className="whitespace-pre-wrap break-words text-[13.5px] leading-5">
                {text}
              </p>
            ) : (
              <RichText text={text} />
            )}
          </div>
        ) : null}

        {theme ? <AiThemeCard theme={theme} /> : null}

        {!mine && text ? (
          <div className="mt-1 flex items-center gap-1 pl-1">
            <ActionButton
              label={copied ? "Скопировано" : "Копировать"}
              icon={<CopyIcon size={12} />}
              onClick={() => onCopy(message)}
              active={copied}
            />
            <ActionButton
              label="Перевести"
              icon={<TranslateIcon size={12} />}
              onClick={() => onTranslate(message)}
              disabled={busy}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
  disabled = false,
  active = false,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "text-accent"
          : "text-faint hover:bg-white/[0.05] hover:text-accent"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function StreamingBubble({ text }: { text: string }) {
  const body = stripAiThemeBlocks(text);

  return (
    <div className="flex gap-2">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
        <AiIcon size={14} />
      </span>

      <div className="flex min-w-0 max-w-[88%] flex-col items-start sm:max-w-[82%]">
        <div className="max-w-full rounded-2xl rounded-bl-md border border-line/70 bg-[var(--color-elevated)] px-3.5 py-2.5 text-[var(--color-soft)]">
          {body ? (
            <>
              <RichText text={body} />
              <span className="mt-1.5 block h-1 w-6 animate-pulse rounded-full bg-accent/70" />
            </>
          ) : (
            <span className="flex items-center gap-1 py-1">
              {[0, 1, 2].map((index) => (
                <span
                  key={index}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent/70"
                  style={{ animationDelay: `${index * 130}ms` }}
                />
              ))}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

const INLINE_TOKEN =
  /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)]+|\*[^*\n]+\*)/g;

function InlineText({ text }: { text: string }) {
  const pieces = text.split(INLINE_TOKEN).filter((piece) => piece.length > 0);

  return (
    <>
      {pieces.map((piece, index) => {
        if (
          piece.startsWith("**") &&
          piece.endsWith("**") &&
          piece.length > 4
        ) {
          return (
            <strong key={index} className="font-semibold text-ink">
              {piece.slice(2, -2)}
            </strong>
          );
        }

        if (
          piece.startsWith("__") &&
          piece.endsWith("__") &&
          piece.length > 4
        ) {
          return (
            <strong key={index} className="font-semibold text-ink">
              {piece.slice(2, -2)}
            </strong>
          );
        }

        if (
          piece.startsWith("`") &&
          piece.endsWith("`") &&
          piece.length > 2
        ) {
          return (
            <code
              key={index}
              className="rounded bg-black/25 px-1 py-0.5 font-mono text-[12px] text-accent-soft"
            >
              {piece.slice(1, -1)}
            </code>
          );
        }

        if (
          piece.startsWith("*") &&
          piece.endsWith("*") &&
          piece.length > 2
        ) {
          return <em key={index}>{piece.slice(1, -1)}</em>;
        }

        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(piece);

        if (link) {
          return (
            <a
              key={index}
              href={link[2]}
              target="_blank"
              rel="noreferrer noopener"
              className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
            >
              {link[1]}
            </a>
          );
        }

        if (/^https?:\/\//.test(piece)) {
          return (
            <a
              key={index}
              href={piece}
              target="_blank"
              rel="noreferrer noopener"
              className="break-all text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
            >
              {piece}
            </a>
          );
        }

        return <span key={index}>{piece}</span>;
      })}
    </>
  );
}

function isBlockLine(line: string) {
  return (
    /^\s*```/.test(line) ||
    /^\s*#{1,4}\s+/.test(line) ||
    /^\s*[-*•]\s+/.test(line) ||
    /^\s*\d+[.)]\s+/.test(line) ||
    /^\s*>/.test(line)
  );
}

function RichText({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;
  let key = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.trim().startsWith("```")) {
      const code: string[] = [];
      index += 1;

      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }

      if (index < lines.length) {
        index += 1;
      }

      blocks.push(
        <pre
          key={key}
          className="overflow-x-auto rounded-xl border border-line/60 bg-black/30 p-2.5 text-[12px] leading-5 text-soft"
        >
          <code>{code.join("\n")}</code>
        </pre>,
      );
      key += 1;
      continue;
    }

    if (/^\s*#{1,4}\s+/.test(line)) {
      const heading = line.replace(/^\s*#{1,4}\s+/, "");
      blocks.push(
        <p key={key} className="text-[13.5px] font-semibold text-ink">
          <InlineText text={heading} />
        </p>,
      );
      key += 1;
      index += 1;
      continue;
    }

    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];

      while (index < lines.length && /^\s*[-*•]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*[-*•]\s+/, ""));
        index += 1;
      }

      blocks.push(
        <ul key={key} className="flex flex-col gap-1">
          {items.map((item, itemIndex) => (
            <li key={itemIndex} className="flex gap-2">
              <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-accent/70" />
              <span className="min-w-0 break-words">
                <InlineText text={item} />
              </span>
            </li>
          ))}
        </ul>,
      );
      key += 1;
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];

      while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*\d+[.)]\s+/, ""));
        index += 1;
      }

      blocks.push(
        <ol key={key} className="flex flex-col gap-1">
          {items.map((item, itemIndex) => (
            <li key={itemIndex} className="flex gap-2">
              <span className="min-w-[14px] text-[11px] font-semibold leading-5 text-accent/80">
                {itemIndex + 1}.
              </span>
              <span className="min-w-0 break-words">
                <InlineText text={item} />
              </span>
            </li>
          ))}
        </ol>,
      );
      key += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quoted: string[] = [];

      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quoted.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }

      blocks.push(
        <blockquote
          key={key}
          className="border-l-2 border-accent/40 pl-2.5 text-muted"
        >
          <InlineText text={quoted.join("\n")} />
        </blockquote>,
      );
      key += 1;
      continue;
    }

    const paragraph: string[] = [];

    while (
      index < lines.length &&
      lines[index].trim() &&
      !isBlockLine(lines[index])
    ) {
      paragraph.push(lines[index].replace(/\s+$/, ""));
      index += 1;
    }

    if (paragraph.length === 0) {
      index += 1;
      continue;
    }

    blocks.push(
      <p key={key} className="whitespace-pre-wrap break-words">
        <InlineText text={paragraph.join("\n")} />
      </p>,
    );
    key += 1;
  }

  return (
    <div className="flex flex-col gap-2 text-[13.5px] leading-[1.65]">
      {blocks}
    </div>
  );
}

function makeTitle(text: string) {
  const line = text.trim().split("\n")[0].replace(/\s+/g, " ");

  if (!line) {
    return AI_DEFAULT_TITLE;
  }

  return line.length > 48 ? `${line.slice(0, 47).trimEnd()}…` : line;
}
