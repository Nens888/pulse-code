import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getTrends } from "@/lib/discover";
import { getFeedPosts, searchPosts, type FeedPost } from "@/lib/posts";
import { searchPeople, getFollowSuggestions } from "@/lib/profiles";
import { EmptyState } from "@/app/components/empty-state";
import {
  FlameIcon,
  SearchIcon,
  SparkleIcon,
  UserIcon,
} from "@/app/components/icons";
import { PersonRow } from "@/app/components/person-row";
import { PostCard } from "@/app/components/post-card";

export const metadata: Metadata = {
  title: "Поиск",
  description: "Поиск людей по @username или имени и постов по словам.",
};

function readQuery(
  params: Record<string, string | string[] | undefined>,
): string {
  const value = params.q;

  return typeof value === "string" ? value.trim() : "";
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <SearchPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchPageContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = readQuery(await searchParams);

  return (
    <>
      <header className="mb-3.5 px-1">
        <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-violet">
          <SearchIcon size={13} /> Найти своё
        </p>
        <h1 className="mt-1 font-display text-[32px] font-semibold leading-none text-ink sm:text-[36px]">
          Поиск
        </h1>
        <p className="mt-1 text-[12.5px] text-muted">
          @username, имя из профиля или слова из постов.
        </p>
      </header>

      <form
        action="/search"
        method="get"
        className="mb-3.5 flex items-center gap-2.5 rounded-[20px] border border-line/70 bg-card/80 px-4 py-2.5 transition-colors focus-within:border-accent/50"
      >
        <SearchIcon size={19} className="shrink-0 text-faint" />
        <label htmlFor="search-query" className="sr-only">
          Поисковый запрос
        </label>
        <input
          id="search-query"
          name="q"
          type="search"
          defaultValue={query}
          autoComplete="off"
          placeholder="Например, @pulse, Аня или дизайн"
          className="h-7 min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-faint"
        />
        <button
          type="submit"
          className="h-8 shrink-0 rounded-full bg-accent px-3.5 text-[12px] font-bold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft"
        >
          Найти
        </button>
      </form>

      <Suspense fallback={<SearchSkeleton />}>
        <SearchContent query={query} />
      </Suspense>
    </>
  );
}

async function SearchContent({ query }: { query: string }) {
  await connection();

  const user = await getCurrentUser();

  if (!query) {
    const [people, trends, popular] = await Promise.all([
      getFollowSuggestions(user?.id ?? null, 5),
      getTrends(8),
      getFeedPosts({ limit: 4 }),
    ]);

    return (
      <>
        <section className="rounded-[22px] border border-line/70 bg-card/80 p-4">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
            <FlameIcon size={16} className="text-accent" /> Что ищут
          </h2>
          {trends.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {trends.map((trend) => (
                <Link
                  key={trend.tag}
                  href={`/search?q=${encodeURIComponent(trend.tag)}`}
                  className="rounded-full border border-line/70 bg-white/[0.02] px-3 py-1.5 text-[12px] text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
                >
                  #{trend.tag}
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-[12px] text-muted">
              Тренды появятся после первых постов.
            </p>
          )}
        </section>

        {people.length > 0 ? (
          <section className="mt-3.5 rounded-[22px] border border-line/70 bg-card/80 p-4">
            <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
              <SparkleIcon size={16} className="text-violet" /> Кого читать
            </h2>
            <div className="mt-3 flex flex-col gap-3.5">
              {people.map((person) => (
                <PersonRow
                  key={person.id}
                  person={person}
                  viewerId={user?.id ?? null}
                />
              ))}
            </div>
          </section>
        ) : null}

        {popular.length > 0 ? (
          <section className="mt-3.5">
            <h2 className="mb-2.5 flex items-center gap-2 px-1 text-[13.5px] font-semibold text-ink">
              <FlameIcon size={16} className="text-accent" /> Свежее в ленте
            </h2>
            <div className="flex flex-col gap-3">
              {popular.map((post) => (
                <PostCard key={post.id} post={post} currentUser={user} compact />
              ))}
            </div>
          </section>
        ) : null}
      </>
    );
  }

  const [people, posts] = await Promise.all([
    searchPeople(query),
    searchPosts(query),
  ]);

  const total = people.length + posts.length;

  if (total === 0) {
    return (
      <EmptyState
        icon={<SearchIcon size={26} />}
        title="Ничего не нашлось"
        description={`По запросу «${query}» нет людей или постов. Попробуйте другое имя, @username или слово.`}
      />
    );
  }

  return (
    <>
      {people.length > 0 ? (
        <section className="rounded-[22px] border border-line/70 bg-card/80 p-4">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
            <UserIcon size={16} className="text-violet" /> Люди
            <span className="text-[11px] font-normal text-faint">
              {people.length}
            </span>
          </h2>
          <div className="mt-3 flex flex-col gap-3.5">
            {people.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                viewerId={user?.id ?? null}
              />
            ))}
          </div>
        </section>
      ) : null}

      {posts.length > 0 ? (
        <section className="mt-3.5">
          <h2 className="mb-2.5 flex items-center gap-2 px-1 text-[13.5px] font-semibold text-ink">
            <SearchIcon size={15} className="text-accent" /> Посты
            <span className="text-[11px] font-normal text-faint">
              {posts.length}
            </span>
          </h2>
          <div className="flex flex-col gap-3">
            {posts.map((post: FeedPost) => (
              <PostCard key={post.id} post={post} currentUser={user} compact />
            ))}
          </div>
        </section>
      ) : null}

      {people.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-line/60 bg-card/60 px-4 py-3 text-[12px] text-muted">
          Людей по запросу не нашлось, но посты есть. Проверьте @username или имя
          в профиле.
        </p>
      ) : null}
    </>
  );
}

function SearchSkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="h-[120px] rounded-[22px] border border-line/60 bg-card/60 skeleton" />
      <div className="h-[180px] rounded-[22px] border border-line/60 bg-card/60 skeleton" />
      <div className="h-[180px] rounded-[24px] border border-line/60 bg-card/60 skeleton" />
    </div>
  );
}

function SearchPageSkeleton() {
  return (
    <>
      <div className="mb-3.5 px-1">
        <div className="h-3 w-24 rounded-full skeleton" />
        <div className="mt-2 h-9 w-40 rounded-full skeleton" />
        <div className="mt-2 h-3 w-64 rounded-full skeleton" />
      </div>
      <div className="mb-3.5 h-[52px] rounded-[20px] border border-line/60 bg-card/60 skeleton" />
      <SearchSkeleton />
    </>
  );
}
