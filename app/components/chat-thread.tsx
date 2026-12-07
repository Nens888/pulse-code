"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTransition } from "react";
import Image from "next/image";
import {
  deleteMessageForEveryone,
  fetchThreadContext,
  fetchThreadMessages,
  hideMessage,
  markThreadRead,
  searchThreadMessages,
  sendMessage,
  toggleMessagePin,
  toggleMessageReaction,
} from "@/app/actions/chats";
import {
  CHAT_MEDIA_ACCEPT,
  CHAT_MEDIA_BUCKET,
  type ChatAttachmentType,
  attachmentLimitLabel,
  attachmentTypeFor,
  extensionForMime,
  maxBytesFor,
} from "@/lib/chat-media";
import { CHAT_REACTION_EMOJI } from "@/lib/chat-reactions";
import { messagePreview } from "@/lib/chat-preview";
import type { ChatMessage, ChatPartner, ChatSearchHit } from "@/lib/chats";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";
import { Avatar } from "./avatar";
import { EMOJI } from "./emoji";
import { ImageLightbox } from "./image-lightbox";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ClipIcon,
  CloseIcon,
  CopyIcon,
  MoreIcon,
  PinIcon,
  ReplyIcon,
  SearchIcon,
  SendIcon,
  SmileIcon,
} from "./icons";
import { PostMedia } from "./post-media";
import { Portal } from "./portal";

type MessageRow = Database["public"]["Tables"]["messages"]["Row"];

type PendingAttachment = {
  file: File;
  url: string;
  type: ChatAttachmentType;
};

type MessageMenu = {
  messageId: string;
  mine: boolean;
  top: number;
  left: number;
};

type SwipeGesture = {
  messageId: string;
  pointerId: number;
  startX: number;
  startY: number;
  axis: "x" | "y" | null;
  dx: number;
};

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} МБ`;
}

async function uploadChatAttachment(
  file: File,
  userId: string,
): Promise<string | null> {
  const extension = extensionForMime(file.type);

  if (!extension) {
    return null;
  }

  const path = `${userId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${extension}`;
  const supabase = createClient();
  const { error } = await supabase.storage
    .from(CHAT_MEDIA_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });

  return error ? null : path;
}

function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  const byId = new Map(current.map((message) => [message.id, message]));

  for (const message of incoming) {
    byId.set(message.id, message);
  }

  return Array.from(byId.values()).sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
}

/** Подсвечивает первое совпадение в результате поиска. */
function highlightMatch(text: string, query: string) {
  const needle = query.trim();

  if (!needle) {
    return text;
  }

  const index = text.toLowerCase().indexOf(needle.toLowerCase());

  if (index === -1) {
    return text;
  }

  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded bg-accent/25 px-0.5 text-accent">
        {text.slice(index, index + needle.length)}
      </mark>
      {text.slice(index + needle.length)}
    </>
  );
}

export function ChatThread({
  partner,
  currentUserId,
  initialMessages,
}: {
  partner: ChatPartner;
  currentUserId: string;
  initialMessages: ChatMessage[];
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; alt: string } | null>(
    null,
  );
  const [menu, setMenu] = useState<MessageMenu | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [menuBusy, setMenuBusy] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [swipe, setSwipe] = useState<{ id: string; dx: number } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState<ChatSearchHit[]>([]);
  const [searchIndex, setSearchIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [unseen, setUnseen] = useState(0);
  const [showJump, setShowJump] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);
  const readTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentUrlRef = useRef<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const swipeGestureRef = useRef<SwipeGesture | null>(null);
  const messageRefs = useRef(new Map<string, HTMLDivElement>());
  const highlightTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimerRef = useRef<number | null>(null);
  const searchTokenRef = useRef(0);
  const pendingJumpRef = useRef<string | null>(null);
  const stickToBottomRef = useRef(true);
  const toastTimerRef = useRef<number | null>(null);
  const draftTimerRef = useRef<number | null>(null);
  const previousCountRef = useRef(initialMessages.length);
  const draftKey = `pulse-chat-draft:${currentUserId}:${partner.id}`;

  const jumpToMessage = useCallback((messageId: string) => {
    const element = messageRefs.current.get(messageId);

    if (!element) {
      setError("Исходное сообщение не загружено.");
      window.setTimeout(() => setError(null), 2500);
      return;
    }

    stickToBottomRef.current = false;
    element.scrollIntoView({ behavior: "smooth", block: "center" });

    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }

    setHighlightId(messageId);
    highlightTimerRef.current = window.setTimeout(
      () => setHighlightId(null),
      1800,
    );
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchHits([]);
    setSearchIndex(0);
    setSearchError(null);
    setSearching(false);
  }, []);

  useEffect(() => {
    return () => {
      if (attachmentUrlRef.current) {
        URL.revokeObjectURL(attachmentUrlRef.current);
      }

      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }

      if (searchTimerRef.current) {
        window.clearTimeout(searchTimerRef.current);
      }

      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }

      if (draftTimerRef.current) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, []);

  // Черновик: возвращаем недописанное сообщение и не теряем его при уходе.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(draftKey);

      if (stored) {
        setContent((current) => current || stored);
      }
    } catch {
      // Приватный режим браузера может запрещать localStorage.
    }
  }, [draftKey]);

  useEffect(() => {
    if (draftTimerRef.current) {
      window.clearTimeout(draftTimerRef.current);
    }

    draftTimerRef.current = window.setTimeout(() => {
      try {
        if (content.trim()) {
          window.localStorage.setItem(draftKey, content);
        } else {
          window.localStorage.removeItem(draftKey);
        }
      } catch {
        // Черновик — удобство, без него чат тоже работает.
      }
    }, 400);

    return () => {
      if (draftTimerRef.current) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, [content, draftKey]);

  // Автовысота поля ввода: сообщение растёт до пяти строк.
  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
  }, [content]);

  useEffect(() => {
    void markThreadRead(partner.id).then(() => {
      window.dispatchEvent(new Event("pulse:badges"));
    });
  }, [partner.id]);

  useEffect(() => {
    const added = messages.length - previousCountRef.current;
    previousCountRef.current = messages.length;

    if (stickToBottomRef.current) {
      bottomRef.current?.scrollIntoView({ block: "end" });
      setUnseen(0);
      return;
    }

    if (added > 0) {
      setUnseen((value) => value + added);
      setShowJump(true);
    }
  }, [messages.length]);

  // Переход к найденному сообщению после подгрузки контекста вокруг него.
  useEffect(() => {
    const targetId = pendingJumpRef.current;

    if (!targetId || !messageRefs.current.has(targetId)) {
      return;
    }

    pendingJumpRef.current = null;
    jumpToMessage(targetId);
  }, [messages, jumpToMessage]);

  // Ctrl/Cmd + F открывает поиск, кнопка в шапке шлёт то же событие.
  useEffect(() => {
    function openSearch() {
      setSearchOpen(true);
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }

    function handleKey(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "f") {
        return;
      }

      const target = event.target as HTMLElement | null;

      if (target?.closest("input, textarea, [contenteditable='true']")) {
        return;
      }

      event.preventDefault();
      openSearch();
    }

    window.addEventListener("pulse:chat-search", openSearch);
    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("pulse:chat-search", openSearch);
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  // Поиск с задержкой: не дёргаем сервер на каждую букву.
  useEffect(() => {
    if (!searchOpen) {
      return;
    }

    const query = searchQuery.trim();

    if (searchTimerRef.current) {
      window.clearTimeout(searchTimerRef.current);
    }

    if (query.length < 2) {
      searchTokenRef.current += 1;
      setSearchHits([]);
      setSearching(false);
      setSearchError(null);
      setSearchIndex(0);
      return;
    }

    setSearching(true);
    const token = ++searchTokenRef.current;

    searchTimerRef.current = window.setTimeout(async () => {
      const result = await searchThreadMessages(partner.id, query);

      if (searchTokenRef.current !== token) {
        return;
      }

      setSearching(false);

      if ("error" in result) {
        setSearchError(result.error);
        setSearchHits([]);
        return;
      }

      setSearchError(null);
      setSearchHits(result.hits);
      setSearchIndex(0);
    }, 280);

    return () => {
      if (searchTimerRef.current) {
        window.clearTimeout(searchTimerRef.current);
      }
    };
  }, [searchQuery, searchOpen, partner.id]);

  // Esc закрывает поиск, даже если фокус уже перешёл к результату.
  useEffect(() => {
    if (!searchOpen) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeSearch();
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => document.removeEventListener("keydown", handleEscape);
  }, [searchOpen, closeSearch]);

  useEffect(() => {
    if (!emojiOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!emojiRef.current?.contains(event.target as Node)) {
        setEmojiOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setEmojiOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [emojiOpen]);

  useEffect(() => {
    if (!menu) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement | null;

      if (target?.closest("[data-chat-message-menu]")) {
        return;
      }

      if (!menuRef.current?.contains(event.target as Node)) {
        setMenu(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu(null);
      }
    }

    function handleScroll() {
      setMenu(null);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [menu]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`pulse-chat-${currentUserId}-${partner.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as MessageRow;
          const belongsToThread =
            (row.sender_id === currentUserId &&
              row.recipient_id === partner.id) ||
            (row.sender_id === partner.id &&
              row.recipient_id === currentUserId);

          if (!belongsToThread) {
            return;
          }

          setMessages((current) => {
            const target = row.reply_to_id
              ? current.find((message) => message.id === row.reply_to_id)
              : null;
            const message: ChatMessage = {
              id: row.id,
              content: row.content,
              timeLabel: "только что",
              createdAt: row.created_at,
              senderId: row.sender_id,
              mine: row.sender_id === currentUserId,
              attachmentUrl: row.attachment_url ?? null,
              attachmentType: row.attachment_type ?? null,
              reactions: [],
              replyTo: target
                ? {
                    id: target.id,
                    content: messagePreview(
                      target.content,
                      target.attachmentType,
                    ),
                    attachmentType: target.attachmentType,
                    mine: target.mine,
                  }
                : null,
              pinned: false,
              pinnedAt: null,
            };

            return mergeMessages(current, [message]);
          });

          if (row.sender_id === partner.id) {
            if (readTimerRef.current) {
              window.clearTimeout(readTimerRef.current);
            }

            readTimerRef.current = window.setTimeout(() => {
              void markThreadRead(partner.id).then(() => {
                window.dispatchEvent(new Event("pulse:badges"));
              });
            }, 500);
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        (payload) => {
          const removedId = (payload.old as { id?: string } | null)?.id;

          if (!removedId) {
            return;
          }

          setMessages((current) =>
            current.filter((message) => message.id !== removedId),
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "message_reactions" },
        () => {
          void fetchThreadMessages(partner.id).then((latest) => {
            if (!latest || latest.length === 0) {
              return;
            }

            const reactionsById = new Map(
              latest.map((message) => [message.id, message.reactions]),
            );

            setMessages((current) =>
              current.map((message) => {
                const reactions = reactionsById.get(message.id);

                return reactions ? { ...message, reactions } : message;
              }),
            );
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "message_pins" },
        () => {
          void fetchThreadMessages(partner.id).then((latest) => {
            if (!latest) {
              return;
            }

            setMessages((current) => {
              const sending = current.filter((message) =>
                message.id.startsWith("temp-"),
              );

              return mergeMessages(latest, sending);
            });
          });
        },
      )
      .subscribe();

    const poll = window.setInterval(async () => {
      const latest = await fetchThreadMessages(partner.id);

      if (!latest) {
        return;
      }

      // Сервер — источник истины: так удалённые сообщения исчезают и без Realtime.
      setMessages((current) => {
        const sending = current.filter((message) =>
          message.id.startsWith("temp-"),
        );

        return mergeMessages(latest, sending);
      });
    }, 12_000);

    return () => {
      if (readTimerRef.current) {
        window.clearTimeout(readTimerRef.current);
      }

      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [currentUserId, partner.id]);

  function clearAttachment() {
    if (attachmentUrlRef.current) {
      URL.revokeObjectURL(attachmentUrlRef.current);
      attachmentUrlRef.current = null;
    }

    setAttachment(null);
    setAttachmentError(null);
  }

  function handleAttachmentChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) {
      return;
    }

    const type = attachmentTypeFor(file.type);

    if (!type) {
      setAttachmentError("Поддерживаются JPG, PNG, WebP, GIF, MP4, WebM и MOV.");
      return;
    }

    if (file.size > maxBytesFor(type)) {
      setAttachmentError(
        `Файл слишком большой: максимум ${attachmentLimitLabel(type)}.`,
      );
      return;
    }

    if (attachmentUrlRef.current) {
      URL.revokeObjectURL(attachmentUrlRef.current);
    }

    const url = URL.createObjectURL(file);

    attachmentUrlRef.current = url;
    setAttachment({ file, url, type });
    setAttachmentError(null);
  }

  function openMenu(
    event: React.MouseEvent<HTMLButtonElement>,
    message: ChatMessage,
  ) {
    if (menu?.messageId === message.id) {
      setMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const width = 248;
    const height = 300;
    const left = Math.min(
      Math.max(8, rect.right - width),
      window.innerWidth - width - 8,
    );
    const top =
      rect.bottom + 6 + height > window.innerHeight - 8
        ? Math.max(8, rect.top - height - 6)
        : rect.bottom + 6;

    setMenuError(null);
    setMenu({ messageId: message.id, mine: message.mine, top, left });
  }

  function handleScroll() {
    const container = scrollRef.current;

    if (!container) {
      return;
    }

    const distance =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const stuck = distance < 120;

    stickToBottomRef.current = stuck;
    setShowJump(distance > 320);

    if (stuck) {
      setUnseen(0);
    }
  }

  function scrollToBottom() {
    stickToBottomRef.current = true;
    setShowJump(false);
    setUnseen(0);
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }

  function showToast(text: string) {
    setToast(text);

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = window.setTimeout(() => setToast(null), 1800);
  }

  async function focusSearchHit(hit: ChatSearchHit) {
    if (messageRefs.current.has(hit.id)) {
      jumpToMessage(hit.id);
      return;
    }

    setSearching(true);
    const context = await fetchThreadContext(partner.id, hit.id);
    setSearching(false);

    if (!context) {
      setSearchError("Не удалось открыть это сообщение.");
      return;
    }

    setSearchError(null);
    pendingJumpRef.current = hit.id;
    setMessages((current) => mergeMessages(current, context));
  }

  function stepSearch(direction: 1 | -1) {
    if (searchHits.length === 0) {
      return;
    }

    const nextIndex =
      (searchIndex + direction + searchHits.length) % searchHits.length;

    setSearchIndex(nextIndex);
    void focusSearchHit(searchHits[nextIndex]);
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      stepSearch(event.shiftKey ? -1 : 1);
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeSearch();
    }
  }

  async function copyMessage(message: ChatMessage) {
    const text = message.content.trim();

    setMenu(null);

    if (!text) {
      showToast("В сообщении нет текста");
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      showToast("Скопировано");
    } catch {
      showToast("Не удалось скопировать");
    }
  }

  function startReply(message: ChatMessage) {
    setReplyTo(message);
    setMenu(null);
    setPinnedOpen(false);

    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }

  function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
    message: ChatMessage,
  ) {
    if (event.pointerType === "mouse" || !event.isPrimary) {
      return;
    }

    const target = event.target as HTMLElement | null;

    if (target?.closest("button, a, input, textarea, video")) {
      return;
    }

    swipeGestureRef.current = {
      messageId: message.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      axis: null,
      dx: 0,
    };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = swipeGestureRef.current;

    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;

    if (!gesture.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        return;
      }

      gesture.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y";

      if (gesture.axis === "x") {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }

    if (gesture.axis !== "x") {
      return;
    }

    const nextDx = Math.max(0, Math.min(88, dx));

    gesture.dx = nextDx;
    setSwipe(nextDx > 0 ? { id: gesture.messageId, dx: nextDx } : null);
  }

  function finishSwipe(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = swipeGestureRef.current;

    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    swipeGestureRef.current = null;
    setSwipe(null);

    if (gesture.axis === "x" && gesture.dx >= 52) {
      const message = messages.find((item) => item.id === gesture.messageId);

      if (message) {
        startReply(message);
      }
    }
  }

  function cancelSwipe(event: React.PointerEvent<HTMLDivElement>) {
    const gesture = swipeGestureRef.current;

    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    swipeGestureRef.current = null;
    setSwipe(null);
  }

  function togglePin() {
    const messageId = menu?.messageId;
    const message = messages.find((item) => item.id === messageId);

    if (!messageId || !message) {
      return;
    }

    setMenuError(null);
    setMenuBusy(true);

    void toggleMessagePin(messageId, !message.pinned).then((result) => {
      setMenuBusy(false);

      if ("error" in result) {
        setMenuError(result.error);
        return;
      }

      setMessages((current) =>
        current.map((item) =>
          item.id === messageId
            ? {
                ...item,
                pinned: result.pinned,
                pinnedAt: result.pinned ? new Date().toISOString() : null,
              }
            : item,
        ),
      );
      setMenu(null);
    });
  }

  function react(messageId: string, emoji: string) {
    const message = messages.find((item) => item.id === messageId);

    if (!message) {
      return;
    }

    const existing = message.reactions.find(
      (reaction) => reaction.emoji === emoji,
    );
    const nextReactions = existing
      ? message.reactions
          .map((reaction) =>
            reaction.emoji === emoji
              ? {
                  ...reaction,
                  count: reaction.mine ? reaction.count - 1 : reaction.count + 1,
                  mine: !reaction.mine,
                }
              : reaction,
          )
          .filter((reaction) => reaction.count > 0)
      : [...message.reactions, { emoji, count: 1, mine: true }];

    setMenu(null);
    setMessages((current) =>
      current.map((item) =>
        item.id === messageId ? { ...item, reactions: nextReactions } : item,
      ),
    );

    void toggleMessageReaction(messageId, emoji).then((result) => {
      if ("reactions" in result) {
        setMessages((current) =>
          current.map((item) =>
            item.id === messageId
              ? { ...item, reactions: result.reactions }
              : item,
          ),
        );
        return;
      }

      // Не удалось — возвращаем состояние с сервера.
      void fetchThreadMessages(partner.id).then((latest) => {
        const fresh = latest?.find((item) => item.id === messageId);

        if (!fresh) {
          return;
        }

        setMessages((current) =>
          current.map((item) =>
            item.id === messageId
              ? { ...item, reactions: fresh.reactions }
              : item,
          ),
        );
      });
    });
  }

  function deleteMessage(mode: "me" | "everyone") {
    const messageId = menu?.messageId;

    if (!messageId) {
      return;
    }

    if (mode === "everyone") {
      const confirmed = window.confirm(
        "Удалить сообщение у всех? Оно исчезнет у собеседника.",
      );

      if (!confirmed) {
        return;
      }
    }

    setMenuError(null);
    setMenuBusy(true);

    const action = mode === "me" ? hideMessage : deleteMessageForEveryone;

    void action(messageId).then((result) => {
      setMenuBusy(false);

      if ("error" in result) {
        setMenuError(result.error);
        return;
      }

      setMenu(null);
      setMessages((current) =>
        current.filter((message) => message.id !== messageId),
      );
      window.dispatchEvent(new Event("pulse:badges"));
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = content.trim();
    const currentAttachment = attachment;
    const currentReply = replyTo;

    if (pending || (!text && !currentAttachment)) {
      return;
    }

    const tempId = `temp-${Date.now()}`;
    const tempMessage: ChatMessage = {
      id: tempId,
      content: text,
      timeLabel: "только что",
      createdAt: new Date().toISOString(),
      senderId: currentUserId,
      mine: true,
      attachmentUrl: currentAttachment?.url ?? null,
      attachmentType: currentAttachment?.type ?? null,
      reactions: [],
      replyTo: currentReply
        ? {
            id: currentReply.id,
            content: messagePreview(
              currentReply.content,
              currentReply.attachmentType,
            ),
            attachmentType: currentReply.attachmentType,
            mine: currentReply.mine,
          }
        : null,
      pinned: false,
      pinnedAt: null,
    };

    setError(null);
    setAttachmentError(null);
    setContent("");
    setEmojiOpen(false);
    setReplyTo(null);

    if (currentAttachment) {
      attachmentUrlRef.current = null;
      setAttachment(null);
    }

    setMessages((current) => mergeMessages(current, [tempMessage]));

    function rollback() {
      setMessages((current) =>
        current.filter((message) => message.id !== tempId),
      );
      setContent(text);
      setReplyTo(currentReply);

      if (currentAttachment) {
        attachmentUrlRef.current = currentAttachment.url;
        setAttachment(currentAttachment);
      }
    }

    startTransition(async () => {
      let attachmentPath: string | null = null;

      if (currentAttachment) {
        attachmentPath = await uploadChatAttachment(
          currentAttachment.file,
          currentUserId,
        );

        if (!attachmentPath) {
          rollback();
          setError("Не удалось загрузить файл. Попробуйте ещё раз.");
          return;
        }
      }

      const formData = new FormData();
      formData.set("recipientId", partner.id);
      formData.set("content", text);

      if (currentReply) {
        formData.set("replyToId", currentReply.id);
      }

      if (attachmentPath && currentAttachment) {
        formData.set("attachmentPath", attachmentPath);
        formData.set("attachmentType", currentAttachment.type);
      }

      const result = await sendMessage(formData);

      if (!result.message) {
        rollback();
        setError(result.error ?? "Не удалось отправить сообщение.");
        return;
      }

      const sent = result.message;

      setMessages((current) =>
        mergeMessages(
          current.filter((message) => message.id !== tempId),
          [sent],
        ),
      );

      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // Черновик уже отправлен — если хранилище недоступно, ничего не ломаем.
      }

      if (currentAttachment) {
        window.setTimeout(() => {
          URL.revokeObjectURL(currentAttachment.url);
        }, 2000);
      }
    });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  function insertEmoji(emoji: string) {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? content.length;
    const next = `${content.slice(0, start)}${emoji}${content.slice(end)}`;

    if (next.length > 4000) {
      setError("Сообщение слишком длинное: максимум 4000 символов.");
      return;
    }

    setError(null);
    setContent(next);

    requestAnimationFrame(() => {
      const position = start + emoji.length;
      textarea?.setSelectionRange(position, position);
    });
  }

  const activeMenu =
    menu && messages.some((message) => message.id === menu.messageId)
      ? menu
      : null;
  const activeMessage = activeMenu
    ? messages.find((message) => message.id === activeMenu.messageId) ?? null
    : null;
  const pinnedMessages = messages
    .filter((message) => message.pinned)
    .sort((a, b) => (b.pinnedAt ?? "").localeCompare(a.pinnedAt ?? ""));
  const latestPin = pinnedMessages[0] ?? null;

  return (
    <section className="ui-surface relative overflow-hidden rounded-[24px] border border-line/70 bg-card/80">
      <div aria-hidden="true" className="chat-backdrop">
        <div className="chat-backdrop-image" />
        <div className="chat-backdrop-tint" />
      </div>

      <div className="relative z-[1] flex h-[calc(100dvh-230px)] min-h-[440px] flex-col">
        {searchOpen ? (
          <div className="border-b border-line/60 bg-panel/85 backdrop-blur-sm">
            <div className="flex items-center gap-1 px-2 py-2">
              <SearchIcon size={15} className="ml-1 shrink-0 text-faint" />

              <label htmlFor="chat-search" className="sr-only">
                Поиск в диалоге
              </label>
              <input
                ref={searchInputRef}
                id="chat-search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Поиск в диалоге"
                maxLength={120}
                autoComplete="off"
                className="h-8 min-w-0 flex-1 bg-transparent px-1 text-[13px] text-ink outline-none placeholder:text-faint"
              />

              <span className="shrink-0 text-[10.5px] tabular-nums text-faint">
                {searching
                  ? "…"
                  : searchHits.length > 0
                    ? `${searchIndex + 1}/${searchHits.length}`
                    : searchQuery.trim().length >= 2
                      ? "0"
                      : ""}
              </span>

              <button
                type="button"
                onClick={() => stepSearch(-1)}
                disabled={searchHits.length === 0}
                aria-label="Предыдущее совпадение"
                title="Предыдущее совпадение (Shift + Enter)"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronUpIcon size={15} />
              </button>
              <button
                type="button"
                onClick={() => stepSearch(1)}
                disabled={searchHits.length === 0}
                aria-label="Следующее совпадение"
                title="Следующее совпадение (Enter)"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronDownIcon size={15} />
              </button>
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Закрыть поиск"
                title="Закрыть поиск (Esc)"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-ink"
              >
                <CloseIcon size={15} />
              </button>
            </div>

            {searchHits.length > 0 ? (
              <ul className="max-h-[42vh] overflow-y-auto border-t border-line/40 px-1.5 pb-1.5 pt-1">
                {searchHits.map((hit, index) => (
                  <li key={hit.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchIndex(index);
                        void focusSearchHit(hit);
                      }}
                      className={`flex w-full flex-col gap-0.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                        index === searchIndex
                          ? "bg-accent/10"
                          : "hover:bg-white/[0.05]"
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-2 text-[10px] text-faint">
                        <span>{hit.mine ? "Вы" : partner.displayName}</span>
                        <span>{hit.timeLabel}</span>
                      </span>
                      <span className="line-clamp-2 text-[12px] leading-4 text-[var(--color-soft)]">
                        {highlightMatch(hit.content, searchQuery)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : searchQuery.trim().length >= 2 && !searching ? (
              <p className="border-t border-line/40 px-3.5 py-2 text-[11.5px] text-faint">
                Ничего не нашлось. Попробуйте другое слово.
              </p>
            ) : null}

            {searchError ? (
              <p
                role="alert"
                className="border-t border-line/40 px-3.5 py-2 text-[11px] text-[#f0a9b5]"
              >
                {searchError}
              </p>
            ) : null}
          </div>
        ) : null}

        {latestPin ? (
          <div className="border-b border-line/60 bg-panel/70 backdrop-blur-sm">
            <div className="flex items-center gap-2 px-3 py-2">
              <button
                type="button"
                onClick={() => jumpToMessage(latestPin.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                title="Перейти к закреплённому сообщению"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent/12 text-accent">
                  <PinIcon size={14} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                    Закреплённое
                    {pinnedMessages.length > 1 ? (
                      <span className="text-faint">
                        · {pinnedMessages.length}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-[var(--color-soft)]">
                    {messagePreview(
                      latestPin.content,
                      latestPin.attachmentType,
                    ) || "Вложение"}
                  </span>
                </span>
              </button>

              {pinnedMessages.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setPinnedOpen((value) => !value)}
                  aria-expanded={pinnedOpen}
                  aria-label={
                    pinnedOpen
                      ? "Свернуть закреплённые сообщения"
                      : "Показать все закреплённые сообщения"
                  }
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-accent ${
                    pinnedOpen ? "rotate-180" : ""
                  }`}
                >
                  <ChevronDownIcon size={15} />
                </button>
              ) : null}
            </div>

            {pinnedOpen && pinnedMessages.length > 1 ? (
              <ul className="max-h-40 overflow-y-auto border-t border-line/50 px-2 py-1.5">
                {pinnedMessages.map((message) => (
                  <li key={message.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setPinnedOpen(false);
                        jumpToMessage(message.id);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/[0.05]"
                    >
                      <PinIcon size={12} className="shrink-0 text-accent" />
                      <span className="min-w-0 flex-1 truncate text-[11.5px] text-muted">
                        {messagePreview(
                          message.content,
                          message.attachmentType,
                        ) || "Вложение"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <div className="relative flex-1 overflow-hidden">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="h-full overflow-x-hidden overflow-y-auto px-3.5 py-4"
          >
          {messages.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {messages.map((message) => {
                const hasMedia = Boolean(
                  message.attachmentUrl && message.attachmentType,
                );
                const hasVideo = hasMedia && message.attachmentType === "video";
                const menuOpen = menu?.messageId === message.id;
                const swipeDx = swipe?.id === message.id ? swipe.dx : 0;
                const highlighted = highlightId === message.id;

                return (
                  <div
                    key={message.id}
                    ref={(element) => {
                      if (element) {
                        messageRefs.current.set(message.id, element);
                      } else {
                        messageRefs.current.delete(message.id);
                      }
                    }}
                    data-message-id={message.id}
                    onPointerDown={(event) => handlePointerDown(event, message)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={finishSwipe}
                    onPointerCancel={cancelSwipe}
                    className={`group relative flex touch-pan-y items-end gap-1.5 rounded-2xl transition-colors duration-500 ${
                      message.mine ? "justify-end" : "justify-start"
                    } ${
                      highlighted
                        ? "bg-accent/10 ring-1 ring-accent/35"
                        : "ring-0"
                    }`}
                  >
                    {!message.mine ? (
                      <Avatar
                        src={partner.avatarUrl}
                        alt={partner.displayName}
                        name={partner.displayName}
                        size={26}
                      />
                    ) : null}

                    <div
                      className="relative flex min-w-0 max-w-[82%] items-end gap-1.5"
                      style={{
                        transform: `translateX(${swipeDx}px)`,
                        transition:
                          swipe?.id === message.id
                            ? "none"
                            : "transform 160ms ease",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          opacity: Math.min(1, swipeDx / 40),
                        }}
                        className="pointer-events-none absolute -left-8 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-accent/15 text-accent"
                      >
                        <ReplyIcon size={14} />
                      </span>

                      <div
                        className={`flex min-w-0 flex-col ${
                          message.mine ? "items-end" : "items-start"
                        }`}
                      >
                      <div
                        onDoubleClick={() => {
                          if (!window.matchMedia("(hover: hover)").matches) {
                            return;
                          }

                          if (window.getSelection()?.toString()) {
                            return;
                          }

                          react(message.id, CHAT_REACTION_EMOJI[0]);
                        }}
                        className={`max-w-full rounded-2xl text-[13.5px] leading-5 ${
                          hasMedia ? "p-1.5" : "px-3.5 py-2"
                        } ${
                          message.mine
                            ? "rounded-br-md bg-accent/90 text-[var(--color-accent-ink)]"
                            : "rounded-bl-md border border-line/70 bg-[var(--color-elevated)] text-[var(--color-soft)]"
                        }`}
                      >
                        {message.replyTo ? (
                          <button
                            type="button"
                            onClick={() =>
                              jumpToMessage(message.replyTo?.id ?? "")
                            }
                            className={`mb-1.5 flex w-full max-w-[240px] flex-col items-start gap-0.5 rounded-lg border-l-2 px-2 py-1 text-left transition-opacity hover:opacity-85 ${
                              message.mine
                                ? "border-[var(--color-accent-ink)]/60 bg-black/15"
                                : "border-accent/70 bg-white/[0.05]"
                            }`}
                            title="Перейти к исходному сообщению"
                          >
                            <span
                              className={`text-[10px] font-semibold ${
                                message.mine
                                  ? "text-[var(--color-accent-ink)]/85"
                                  : "text-accent"
                              }`}
                            >
                              {message.replyTo.mine
                                ? "Вы"
                                : partner.displayName}
                            </span>
                            <span
                              className={`line-clamp-2 text-[11.5px] leading-4 ${
                                message.mine
                                  ? "text-[var(--color-accent-ink)]/85"
                                  : "text-[var(--color-soft)]/85"
                              }`}
                            >
                              {message.replyTo.content ||
                                (message.replyTo.attachmentType === "video"
                                  ? "Видео"
                                  : "Фото")}
                            </span>
                          </button>
                        ) : null}

                        {hasMedia && !hasVideo ? (
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({
                                url: message.attachmentUrl ?? "",
                                alt: "Фото в сообщении",
                              })
                            }
                            aria-label="Открыть фото"
                            className="block w-[262px] max-w-full cursor-zoom-in overflow-hidden rounded-xl"
                          >
                            <PostMedia
                              urls={[message.attachmentUrl ?? ""]}
                              alt="Фото в сообщении"
                              unoptimized={Boolean(
                                message.attachmentUrl?.startsWith("blob:"),
                              )}
                              sizes="(min-width: 1024px) 262px, 60vw"
                            />
                          </button>
                        ) : null}

                        {hasVideo ? (
                          <video
                            src={message.attachmentUrl ?? undefined}
                            controls
                            playsInline
                            preload="metadata"
                            className="mb-1 block max-h-[300px] w-[262px] max-w-full rounded-xl bg-black/60"
                          />
                        ) : null}

                        {message.content ? (
                          <p
                            className={`whitespace-pre-wrap break-words ${
                              hasMedia ? "px-2 pt-1.5" : ""
                            }`}
                          >
                            {message.content}
                          </p>
                        ) : null}

                        <p
                          className={`mt-1 text-right text-[9.5px] ${
                            hasMedia ? "px-1.5 pb-0.5" : ""
                          } ${
                            message.mine
                              ? "text-[var(--color-accent-ink)]"
                              : "text-faint"
                          }`}
                        >
                          {message.timeLabel}
                        </p>
                      </div>

                      {message.reactions.length > 0 ? (
                        <div
                          className={`mt-1 flex flex-wrap gap-1 ${
                            message.mine ? "justify-end" : ""
                          }`}
                        >
                          {message.reactions.map((reaction) => (
                            <button
                              key={reaction.emoji}
                              type="button"
                              onClick={() => react(message.id, reaction.emoji)}
                              aria-pressed={reaction.mine}
                              aria-label={`Реакция ${reaction.emoji}, всего ${reaction.count}`}
                              className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10.5px] leading-none transition-colors ${
                                reaction.mine
                                  ? "border-accent/60 bg-accent/15 text-accent"
                                  : "border-line/70 bg-[var(--color-elevated)] text-muted hover:border-accent/40 hover:text-accent"
                              }`}
                            >
                              <span className="text-[12px] leading-none">
                                {reaction.emoji}
                              </span>
                              {reaction.count > 1 ? (
                                <span>{reaction.count}</span>
                              ) : null}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      data-chat-message-menu
                      onClick={(event) => openMenu(event, message)}
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                      aria-label="Действия с сообщением"
                      title="Действия с сообщением"
                      className={`mb-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full transition-all hover:bg-white/[0.06] hover:text-ink ${
                        menuOpen
                          ? "text-accent opacity-100"
                          : "text-[var(--color-muted)] opacity-40 focus-visible:opacity-100 group-hover:opacity-100"
                      }`}
                    >
                      <MoreIcon size={15} />
                    </button>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <span className="text-[34px]">💬</span>
              <p className="mt-2 text-[13.5px] font-medium text-[var(--color-soft)]">
                Здесь пока тихо
              </p>
              <p className="mt-1 max-w-[280px] text-[12px] leading-5 text-muted">
                Напишите первое сообщение — собеседник увидит его в чате.
              </p>
            </div>
          )}
        </div>

          {showJump ? (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="К последним сообщениям"
              title="К последним сообщениям"
              className="absolute bottom-3 right-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-line bg-panel/95 text-[var(--color-soft)] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.9)] backdrop-blur transition-colors hover:border-accent/40 hover:text-accent"
            >
              <ChevronDownIcon size={17} />
              {unseen > 0 ? (
                <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-[18px] text-[var(--color-accent-ink)]">
                  {unseen > 99 ? "99+" : unseen}
                </span>
              ) : null}
            </button>
          ) : null}
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="border-t border-line/60 bg-[var(--color-field)]/80 px-3 py-2.5"
        >
          {error ? (
            <p role="alert" className="mb-1.5 text-[11.5px] text-[#f0a9b5]">
              {error}
            </p>
          ) : null}
          {attachmentError ? (
            <p role="alert" className="mb-1.5 text-[11.5px] text-[#f0a9b5]">
              {attachmentError}
            </p>
          ) : null}

          {replyTo ? (
            <div className="mb-2 flex items-center gap-2 rounded-2xl border border-line bg-[var(--color-elevated)] p-2">
              <span className="h-9 w-0.5 shrink-0 rounded-full bg-accent" />
              <ReplyIcon size={15} className="shrink-0 text-accent" />
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] font-semibold text-accent">
                  Ответ {replyTo.mine ? "себе" : partner.displayName}
                </p>
                <p className="mt-0.5 truncate text-[11.5px] text-muted">
                  {messagePreview(replyTo.content, replyTo.attachmentType) ||
                    "Вложение"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                aria-label="Отменить ответ"
                title="Отменить ответ"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--color-muted)] transition-colors hover:bg-white/[0.08] hover:text-ink"
              >
                <CloseIcon size={14} />
              </button>
            </div>
          ) : null}

          {attachment ? (
            <div className="mb-2 flex items-center gap-2.5 rounded-2xl border border-line bg-[var(--color-elevated)] p-2">
              <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-black/40">
                {attachment.type === "image" ? (
                  <Image
                    src={attachment.url}
                    alt="Выбранное фото"
                    fill
                    sizes="56px"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <video
                    src={attachment.url}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium text-[var(--color-soft)]">
                  {attachment.file.name || (attachment.type === "video" ? "Видео" : "Фото")}
                </span>
                <span className="mt-0.5 block text-[10.5px] text-faint">
                  {attachment.type === "video" ? "Видео" : "Фото"} ·{" "}
                  {formatFileSize(attachment.file.size)}
                </span>
              </span>
              <button
                type="button"
                onClick={clearAttachment}
                disabled={pending}
                aria-label="Убрать вложение"
                title="Убрать вложение"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--color-muted)] transition-colors hover:bg-white/[0.08] hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CloseIcon size={15} />
              </button>
            </div>
          ) : null}

          <div className="flex items-end gap-2">
            <div ref={emojiRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setEmojiOpen((value) => !value)}
                disabled={pending}
                aria-expanded={emojiOpen}
                aria-label="Добавить эмодзи"
                title="Добавить эмодзи"
                className={`grid h-10 w-10 place-items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  emojiOpen
                    ? "bg-accent/15 text-accent"
                    : "text-[var(--color-muted)] hover:bg-white/[0.06] hover:text-accent"
                }`}
              >
                <SmileIcon size={20} />
              </button>

              {emojiOpen ? (
                <div
                  role="group"
                  aria-label="Эмодзи"
                  className="absolute bottom-12 left-0 z-30 grid w-[236px] grid-cols-7 gap-1 rounded-2xl border border-line bg-panel p-2 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)]"
                >
                  {EMOJI.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => insertEmoji(emoji)}
                      aria-label={`Вставить ${emoji}`}
                      className="grid h-7 w-7 place-items-center rounded-lg text-[17px] transition-transform hover:scale-125 hover:bg-white/[0.06]"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <label htmlFor="chat-message" className="sr-only">
              Сообщение для {partner.displayName}
            </label>
            <textarea
              ref={textareaRef}
              id="chat-message"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={4000}
              disabled={pending}
              placeholder="Написать сообщение..."
              className="max-h-28 min-h-10 flex-1 resize-none rounded-2xl border border-line bg-[var(--color-field)] px-3.5 py-2.5 text-[13.5px] leading-5 text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <input
              ref={fileInputRef}
              type="file"
              accept={CHAT_MEDIA_ACCEPT}
              onChange={handleAttachmentChange}
              aria-label="Прикрепить фото или видео"
              className="sr-only"
              tabIndex={-1}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={pending}
              aria-label="Прикрепить фото или видео"
              title="Прикрепить фото или видео"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--color-muted)] transition-colors hover:bg-white/[0.06] hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ClipIcon size={19} />
            </button>

            <button
              type="submit"
              disabled={pending || (!content.trim() && !attachment)}
              aria-label="Отправить сообщение"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-45"
            >
              <SendIcon size={18} />
            </button>
          </div>
          <p className="mt-1 pl-1 text-[10px] text-faint">
            {pending
              ? attachment
                ? "Загружаем вложение…"
                : "Отправляем…"
              : "Enter — отправить, Shift + Enter — новая строка. Фото до 8 МБ, видео до 25 МБ."}
          </p>
        </form>

        {toast ? (
          <div className="pointer-events-none absolute bottom-24 left-1/2 z-[90] -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-panel/95 px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--color-soft)] shadow-[0_14px_36px_-12px_rgba(0,0,0,0.9)]">
            {toast}
          </div>
        ) : null}
      </div>

      {activeMenu ? (
        <Portal>
          <div
            ref={menuRef}
            role="menu"
            aria-label="Действия с сообщением"
            style={{ top: activeMenu.top, left: activeMenu.left }}
            className="fixed z-[85] w-[248px] rounded-2xl border border-line bg-panel p-1.5 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.85)]"
          >
          <div className="flex items-center justify-between gap-0.5 px-0.5 pb-1">
            {CHAT_REACTION_EMOJI.map((emoji) => {
              const active = messages
                .find((message) => message.id === activeMenu.messageId)
                ?.reactions.some(
                  (reaction) => reaction.emoji === emoji && reaction.mine,
                );

              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => react(activeMenu.messageId, emoji)}
                  aria-pressed={Boolean(active)}
                  aria-label={`Реакция ${emoji}`}
                  className={`grid h-8 w-8 place-items-center rounded-full text-[17px] transition-transform hover:scale-110 ${
                    active ? "bg-accent/15" : "hover:bg-white/[0.06]"
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>

          <div className="my-1 h-px bg-line/60" />

          <button
            type="button"
            role="menuitem"
            disabled={menuBusy}
            onClick={() => {
              if (activeMessage) {
                startReply(activeMessage);
              }
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:bg-white/[0.06] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ReplyIcon size={15} /> Ответить
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={menuBusy}
            onClick={togglePin}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:bg-white/[0.06] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PinIcon size={15} />
            {activeMessage?.pinned ? "Открепить" : "Закрепить"}
          </button>

          {activeMessage?.content.trim() ? (
            <button
              type="button"
              role="menuitem"
              disabled={menuBusy}
              onClick={() => {
                if (activeMessage) {
                  void copyMessage(activeMessage);
                }
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:bg-white/[0.06] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CopyIcon size={15} /> Копировать текст
            </button>
          ) : null}

          <div className="my-1 h-px bg-line/60" />

          <button
            type="button"
            role="menuitem"
            disabled={menuBusy}
            onClick={() => deleteMessage("me")}
            className="flex w-full items-center rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:bg-white/[0.06] hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            Удалить у себя
          </button>

          {activeMenu.mine ? (
            <button
              type="button"
              role="menuitem"
              disabled={menuBusy}
              onClick={() => deleteMessage("everyone")}
              className="flex w-full items-center rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[#f0a9b5] transition-colors hover:bg-[#8d2940]/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Удалить у всех
            </button>
          ) : null}

          {menuError ? (
            <p
              role="alert"
              className="px-3 pb-1 pt-1.5 text-[11px] text-[#f0a9b5]"
            >
              {menuError}
            </p>
          ) : null}
        </div>
        </Portal>
      ) : null}

      {lightbox ? (
        <ImageLightbox
          url={lightbox.url}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      ) : null}
    </section>
  );
}
