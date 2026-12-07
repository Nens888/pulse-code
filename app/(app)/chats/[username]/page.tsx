import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import {
  getChatMessages,
  getChatPartnerByUsername,
  isConversationPinned,
} from "@/lib/chats";
import { Avatar } from "@/app/components/avatar";
import { ChatSearchButton } from "@/app/components/chat-search-button";
import { ChatThread } from "@/app/components/chat-thread";
import { DialogMenu } from "@/app/components/dialog-menu";
import { EmptyState } from "@/app/components/empty-state";
import { ArrowLeftIcon, ChatIcon } from "@/app/components/icons";
import { VerifiedBadge } from "@/app/components/verified-badge";

export const metadata: Metadata = {
  title: "Диалог",
  description: "Личный диалог в Pulse.",
};

type PageProps = {
  params: Promise<{ username: string }>;
};

export async function ChatPageView({ username }: { username: string }) {
  await connection();

  const currentUser = await getCurrentUser();
  const partner = await getChatPartnerByUsername(username);

  if (!partner) {
    notFound();
  }

  if (!currentUser) {
    return (
      <EmptyState
        icon={<ChatIcon size={26} />}
        title="Войдите в аккаунт"
        description="Личные сообщения доступны авторизованным пользователям."
      />
    );
  }

  if (partner.id === currentUser.id) {
    return (
      <EmptyState
        icon={<ChatIcon size={26} />}
        title="Это вы"
        description="Нельзя отправить сообщение самому себе. Найдите собеседника в поиске."
      />
    );
  }

  const [messages, pinned] = await Promise.all([
    getChatMessages(currentUser.id, partner.id),
    isConversationPinned(currentUser.id, partner.id),
  ]);

  return (
    <>
      <header className="mb-2.5 flex items-center gap-2.5">
        <Link
          href="/chats"
          aria-label="К списку чатов"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line/70 bg-card/70 text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
        >
          <ArrowLeftIcon size={16} />
        </Link>
        <Link
          href={`/u/${partner.username}`}
          className="flex min-w-0 items-center gap-2.5 rounded-full transition-opacity hover:opacity-80"
        >
          <Avatar
            src={partner.avatarUrl}
            alt={partner.displayName}
            name={partner.displayName}
            size={36}
          />
          <span className="min-w-0">
            <span className="flex min-w-0 items-center gap-1.5 truncate text-[13.5px] font-semibold leading-tight text-ink">
              <span className="truncate">{partner.displayName}</span>
              {partner.isAdmin ? <VerifiedBadge size={13} /> : null}
            </span>
            <span className="block truncate text-[11px] leading-tight text-muted">
              @{partner.username}
            </span>
          </span>
        </Link>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <ChatSearchButton />
          <DialogMenu
            partnerId={partner.id}
            pinned={pinned}
            redirectTo="/chats"
          />
        </div>
      </header>

      <ChatThread
        partner={partner}
        currentUserId={currentUser.id}
        initialMessages={messages}
      />
    </>
  );
}

export default function ChatPage({ params }: PageProps) {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatPageContent params={params} />
    </Suspense>
  );
}

async function ChatPageContent({ params }: PageProps) {
  const { username } = await params;

  return <ChatPageView username={username} />;
}

function ChatSkeleton() {
  return (
    <div className="overflow-hidden rounded-[24px] border border-line/60 bg-card/60">
      <div className="h-[calc(100dvh-230px)] min-h-[440px] p-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full skeleton" />
          <div className="h-9 w-36 rounded-full skeleton" />
        </div>
        <div className="mt-8 flex flex-col gap-3">
          <div className="h-12 w-2/3 rounded-2xl skeleton" />
          <div className="ml-auto h-12 w-1/2 rounded-2xl skeleton" />
          <div className="h-16 w-3/5 rounded-2xl skeleton" />
        </div>
      </div>
    </div>
  );
}
