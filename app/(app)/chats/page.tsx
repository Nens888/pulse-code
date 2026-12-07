import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getConversations } from "@/lib/chats";
import { getFollowSuggestions } from "@/lib/profiles";
import { ChatListItem } from "@/app/components/chat-list-item";
import { EmptyState } from "@/app/components/empty-state";
import { ChatIcon, SearchIcon, SparkleIcon } from "@/app/components/icons";
import { PersonRow } from "@/app/components/person-row";

export const metadata: Metadata = {
  title: "Чаты",
  description: "Личные диалоги в Pulse.",
};

export default function ChatsPage() {
  return (
    <>
      <header className="mb-3.5 flex items-end justify-between gap-3 px-1">
        <div>
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-violet">
            <ChatIcon size={13} /> Шёпот
          </p>
          <h1 className="mt-1 font-display text-[32px] font-semibold leading-none text-ink sm:text-[36px]">
            Чаты
          </h1>
          <p className="mt-1 text-[12.5px] text-muted">
            Личные разговоры — без лишних глаз.
          </p>
        </div>
        <Link
          href="/search"
          className="mb-1 flex h-9 items-center gap-1.5 rounded-full border border-line/70 bg-card/70 px-3 text-[12px] font-medium text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
        >
          <SearchIcon size={14} />
          Найти
        </Link>
      </header>

      <Suspense fallback={<ChatsSkeleton />}>
        <ChatsContent />
      </Suspense>
    </>
  );
}

async function ChatsContent() {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    return (
      <EmptyState
        icon={<ChatIcon size={26} />}
        title="Войдите в аккаунт"
        description="Личные сообщения доступны авторизованным пользователям."
      />
    );
  }

  const [conversations, people] = await Promise.all([
    getConversations(user.id),
    getFollowSuggestions(user.id, 4),
  ]);

  return (
    <>
      {conversations.length > 0 ? (
        <div className="ui-surface overflow-hidden rounded-[24px] border border-line/70 bg-card/80">
          {conversations.map((conversation, index) => (
            <ChatListItem
              key={conversation.partner.id}
              conversation={conversation}
              showBorder={index > 0}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<ChatIcon size={26} />}
          title="Диалогов пока нет"
          description="Найдите человека и напишите первым — тишина иногда слишком громкая."
        />
      )}

      {people.length > 0 ? (
        <section className="ui-surface mt-4 rounded-[22px] border border-line/70 bg-card/80 p-4">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
            <SparkleIcon size={16} className="text-violet" /> Начать диалог
          </h2>
          <div className="mt-3 flex flex-col gap-3.5">
            {people.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                viewerId={user.id}
                compact
                showBio={false}
              />
            ))}
          </div>
          <Link
            href="/search"
            className="mt-3 inline-flex text-[12px] font-semibold text-violet transition-colors hover:text-[var(--color-accent)]"
          >
            Найти другого человека →
          </Link>
        </section>
      ) : null}
    </>
  );
}

function ChatsSkeleton() {
  return (
    <div className="overflow-hidden rounded-[24px] border border-line/60 bg-card/60">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className={`flex items-center gap-3 px-3.5 py-3.5 ${
            index > 0 ? "border-t border-line/40" : ""
          }`}
        >
          <div className="h-11 w-11 rounded-full skeleton" />
          <div className="flex-1">
            <div className="h-3 w-36 rounded-full skeleton" />
            <div className="mt-2 h-2.5 w-52 rounded-full skeleton" />
          </div>
        </div>
      ))}
    </div>
  );
}
