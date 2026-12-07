import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getPopularPosts, getTrends } from "@/lib/discover";
import { getFollowSuggestions } from "@/lib/profiles";
import { EmptyState } from "@/app/components/empty-state";
import { FlameIcon, SparkleIcon } from "@/app/components/icons";
import { PersonRow } from "@/app/components/person-row";
import { PostCard } from "@/app/components/post-card";

export const metadata: Metadata = {
  title: "Интересное",
  description: "Тренды и популярное в Pulse.",
};

export default function InterestingPage() {
  return (
    <>
      <header className="mb-3.5 px-1">
        <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-accent">
          <SparkleIcon size={13} /> Компас
        </p>
        <h1 className="mt-1 font-display text-[32px] font-semibold leading-none text-ink sm:text-[36px]">
          Интересное
        </h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Тренды, популярное и люди, которых стоит увидеть.
        </p>
      </header>

      <Suspense fallback={<InterestingSkeleton />}>
        <InterestingContent />
      </Suspense>
    </>
  );
}

async function InterestingContent() {
  await connection();

  const user = await getCurrentUser();
  const [trends, popular, people] = await Promise.all([
    getTrends(8),
    getPopularPosts(4),
    getFollowSuggestions(user?.id ?? null, 4),
  ]);

  return (
    <>
      <section
        id="trends"
        className="scroll-mt-24 rounded-[22px] border border-line/70 bg-card/80 p-4"
      >
        <h2 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <FlameIcon size={16} className="text-accent" /> Тренды
        </h2>
        {trends.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {trends.map((trend, index) => (
              <Link
                key={trend.tag}
                href={`/search?q=${encodeURIComponent(trend.tag)}`}
                className="flex items-center gap-2 rounded-full border border-line/70 bg-white/[0.02] px-3 py-1.5 text-[12.5px] text-soft transition-colors hover:border-accent/40 hover:text-accent"
              >
                <span className="text-[10px] font-bold tabular-nums text-faint">
                  0{index + 1}
                </span>
                #{trend.tag}
                <span className="text-[10.5px] text-faint">{trend.count}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[12.5px] leading-5 text-muted">
            Тренды появятся, когда в постах начнут встречаться #хэштеги.
          </p>
        )}
      </section>

      <section className="mt-3.5">
        <h2 className="mb-2.5 flex items-center gap-2 px-1 text-[14px] font-semibold text-ink">
          <FlameIcon size={16} className="text-accent" /> Популярное
        </h2>
        {popular.length > 0 ? (
          <div className="flex flex-col gap-3">
            {popular.map((post) => (
              <PostCard key={post.id} post={post} currentUser={user} compact />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<FlameIcon size={26} />}
            title="Пока нечему гореть"
            description="Как только появятся лайки и комментарии, популярное соберётся здесь."
          />
        )}
      </section>

      <section className="mt-4 rounded-[22px] border border-line/70 bg-card/80 p-4">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <SparkleIcon size={16} className="text-accent" /> Кого читать
        </h2>
        {people.length > 0 ? (
          <div className="mt-3 flex flex-col gap-3.5">
            {people.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                viewerId={user?.id ?? null}
                showBio
              />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[12.5px] leading-5 text-muted">
            Новые люди скоро появятся тут.
          </p>
        )}
      </section>
    </>
  );
}

function InterestingSkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="h-[150px] rounded-[22px] border border-line/60 bg-card/60 skeleton" />
      <div className="h-[220px] rounded-[22px] border border-line/60 bg-card/60 skeleton" />
      <div className="h-[150px] rounded-[22px] border border-line/60 bg-card/60 skeleton" />
    </div>
  );
}
