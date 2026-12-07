import Link from "next/link";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPopularPosts } from "@/lib/discover";
import { getFeedPosts, type FeedPost } from "@/lib/posts";
import { Composer } from "./composer";
import { EmptyState } from "./empty-state";
import { PulseIcon } from "./icons";
import { PostCard } from "./post-card";

function todayLabel() {
  const value = new Intl.DateTimeFormat("ru", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return value.charAt(0).toUpperCase() + value.slice(1);
}

export async function Feed({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();

  const params = await searchParams;
  const rawTab = paramValue(params, "tab");
  const tab = rawTab === "popular" ? "popular" : "fresh";

  const [currentUser, posts] = await Promise.all([
    getCurrentUser(),
    tab === "popular" ? getPopularPosts(30) : getFeedPosts({ limit: 30 }),
  ]);

  return (
    <>
      <header className="mb-3.5 flex items-end justify-between gap-3 px-1">
        <div>
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-accent">
            <span className="animate-flicker">✦</span> Pulse
          </p>
          <h1 className="mt-1 font-display text-[32px] font-semibold leading-none tracking-[-0.01em] text-ink sm:text-[36px]">
            Лента
          </h1>
          <p className="mt-1 text-[12.5px] text-muted">{todayLabel()}</p>
        </div>
        <div className="flex rounded-full border border-line/70 bg-card/70 p-1">
          <TabLink href="/" active={tab === "fresh"} label="Свежее" />
          <TabLink href="/?tab=popular" active={tab === "popular"} label="В тренде" />
        </div>
      </header>

      {tab === "fresh" ? <Composer user={currentUser} /> : null}

      {posts.length > 0 ? (
        <div className="mt-3.5 flex flex-col gap-3">
          {posts.map((post: FeedPost) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<PulseIcon size={26} />}
          title="Здесь пока что тихо"
          description="Опубликуйте первую запись или загляните позже — лента оживёт."
          className="mt-4"
        />
      )}
    </>
  );
}

function TabLink({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-8 items-center rounded-full px-3 text-[12px] font-medium transition-colors ${
        active
          ? "bg-accent text-[var(--color-accent-ink)]"
          : "text-[var(--color-muted)] hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );
}

export function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-[145px] rounded-[26px] border border-line/60 bg-card/60 skeleton" />
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="rounded-[24px] border border-line/60 bg-card/60 p-4"
        >
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-full skeleton" />
            <div className="flex-1">
              <div className="h-3 w-32 rounded-full skeleton" />
              <div className="mt-2 h-2.5 w-24 rounded-full skeleton" />
            </div>
          </div>
          <div className="mt-3.5 h-3 w-full rounded-full skeleton" />
          <div className="mt-2 h-3 w-4/5 rounded-full skeleton" />
          <div className="mt-4 h-8 w-44 rounded-full skeleton" />
        </div>
      ))}
    </div>
  );
}

function paramValue(
  params: Record<string, string | string[] | undefined>,
  key: string,
) {
  const value = params[key];

  return typeof value === "string" ? value : null;
}
