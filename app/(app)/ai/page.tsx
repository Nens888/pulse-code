import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAiConversation, listAiConversations } from "@/app/actions/ai";
import { PulseAi } from "@/app/components/pulse-ai";
import { getCurrentUser } from "@/lib/auth";
import { isAiConfigured } from "@/lib/ai";

export const metadata: Metadata = {
  title: "Pulse AI",
  description:
    "Встроенный помощник Pulse: вопросы, переводы сообщений и идеи для постов.",
};

export default function AiPage() {
  return (
    <Suspense fallback={<AiSkeleton />}>
      <AiScreen />
    </Suspense>
  );
}

async function AiScreen() {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const conversations = await listAiConversations();
  const latest = conversations[0]
    ? await getAiConversation(conversations[0].id)
    : null;

  return (
    <PulseAi
      configured={isAiConfigured()}
      initialConversations={conversations}
      initialConversationId={latest?.conversation.id ?? null}
      initialMessages={latest?.messages ?? []}
    />
  );
}

function AiSkeleton() {
  return (
    <section
      aria-hidden="true"
      className="ui-surface overflow-hidden rounded-[24px] border border-line/70 bg-card/80"
    >
      <div className="flex h-[calc(100dvh-170px)] min-h-[320px] lg:h-[calc(100dvh-130px)]">
        <div className="hidden w-[228px] shrink-0 flex-col gap-2 border-r border-line/60 p-2.5 md:flex">
          <div className="h-9 rounded-xl skeleton" />
          <div className="mt-2 h-4 w-20 rounded-full skeleton" />
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-12 rounded-xl skeleton" />
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2.5 border-b border-line/60 px-3 py-2.5 sm:px-4">
            <div className="h-9 w-9 rounded-full skeleton" />
            <div className="flex-1">
              <div className="h-4 w-28 rounded-full skeleton" />
              <div className="mt-1.5 h-3 w-44 rounded-full skeleton" />
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-center gap-3 px-4 py-6">
            <div className="mx-auto h-16 w-16 rounded-full skeleton" />
            <div className="mx-auto h-6 w-40 rounded-full skeleton" />
            <div className="mx-auto h-3 w-64 rounded-full skeleton" />
            <div className="mx-auto mt-3 grid w-full max-w-[470px] gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="h-11 rounded-2xl skeleton" />
              ))}
            </div>
          </div>

          <div className="border-t border-line/60 px-3 py-2.5 sm:px-4">
            <div className="h-14 rounded-[20px] skeleton" />
          </div>
        </div>
      </div>
    </section>
  );
}
