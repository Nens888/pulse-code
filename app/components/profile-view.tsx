import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { SessionUser } from "@/lib/auth";
import { getCurrentUser } from "@/lib/auth";
import {
  getProfileByUsername,
  getProfileById,
  getProfileStats,
  isFollowing,
  type PublicProfile,
} from "@/lib/profiles";
import {
  getFeedPosts,
  getLikedPosts,
  getRepostedPosts,
  type FeedPost,
} from "@/lib/posts";
import { Avatar } from "./avatar";
import { EditProfileDialog } from "./edit-profile-dialog";
import { EmptyState } from "./empty-state";
import { FollowButton } from "./follow-button";
import { ChatIcon, PulseIcon, RepostIcon, SettingsIcon } from "./icons";
import { PostCard } from "./post-card";
import { VerifiedBadge } from "./verified-badge";

export type ProfileTab = "posts" | "likes" | "reposts";

function readTab(value: string | string[] | undefined): ProfileTab {
  return value === "likes" || value === "reposts" ? value : "posts";
}

async function fetchPosts(
  profile: PublicProfile,
  tab: ProfileTab,
): Promise<FeedPost[]> {
  if (tab === "likes") {
    return getLikedPosts(profile.id);
  }

  if (tab === "reposts") {
    return getRepostedPosts(profile.id);
  }

  return getFeedPosts({ authorId: profile.id });
}

export async function ProfileView({
  username,
  searchParams,
}: {
  username?: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();

  const [currentUser, params] = await Promise.all([
    getCurrentUser() as Promise<SessionUser | null>,
    searchParams,
  ]);
  const tab = readTab(params.tab);

  const profile = username
    ? await getProfileByUsername(username)
    : currentUser
      ? await getProfileById(currentUser.id)
      : null;

  if (!profile) {
    if (username) {
      notFound();
    }

    return (
      <EmptyState
        icon={<PulseIcon size={26} />}
        title="Профиль не найден"
        description="Войдите в аккаунт, чтобы увидеть свой профиль."
      />
    );
  }

  const isMe =
    Boolean(currentUser) &&
    (currentUser?.id === profile.id || currentUser?.username === profile.username);

  const [stats, following, posts] = await Promise.all([
    getProfileStats(profile.id),
    currentUser ? isFollowing(currentUser.id, profile.id) : Promise.resolve(false),
    fetchPosts(profile, tab),
  ]);

  const coverSrc = profile.coverUrl ?? "/images/post-sunset.png";
  const joinedLabel = new Intl.DateTimeFormat("ru", {
    month: "long",
    year: "numeric",
  }).format(new Date(profile.createdAt));

  return (
    <>
      <section className="ui-surface overflow-hidden rounded-[26px] border border-line/70 bg-card/80">
        <div className="relative h-[148px] sm:h-[176px]">
          <Image
            src={coverSrc}
            alt=""
            fill
            preload
            sizes="(min-width: 1024px) 760px, 100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/35 to-transparent" />
        </div>

        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="-mt-11 flex items-end justify-between gap-3">
            <span className="rounded-full ring-4 ring-card">
              <Avatar
                src={profile.avatarUrl}
                alt={profile.displayName}
                name={profile.displayName}
                size={84}
              />
            </span>

            <div className="mb-1 flex flex-wrap items-center justify-end gap-2">
              {isMe ? (
                <>
                  <Link
                    href="/settings"
                    aria-label="Настройки профиля"
                    title="Настройки"
                    className="grid h-9 w-9 place-items-center rounded-full border border-line/70 text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
                  >
                    <SettingsIcon size={17} />
                  </Link>
                  <EditProfileDialog user={currentUser as SessionUser} />
                </>
              ) : (
                <>
                  <Link
                    href={`/chats/${profile.username}`}
                    className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-white/[0.03] px-3.5 text-[12.5px] font-semibold text-[var(--color-soft)] transition-colors hover:border-violet/40 hover:text-violet"
                  >
                    <ChatIcon size={15} />
                    Написать
                  </Link>
                  {currentUser ? (
                    <FollowButton
                      userId={profile.id}
                      initialFollowing={following}
                    />
                  ) : null}
                </>
              )}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-[30px] font-semibold leading-none tracking-[-0.01em] text-ink">
                {profile.displayName}
              </h1>
              {profile.isAdmin ? <VerifiedBadge size={21} /> : null}
            </div>
            <p className="mt-1 text-[13.5px] text-muted">@{profile.username}</p>

            {profile.bio ? (
              <p className="mt-3 max-w-[520px] whitespace-pre-wrap text-[13.5px] leading-6 text-[var(--color-soft)]">
                {profile.bio}
              </p>
            ) : (
              <p className="mt-3 text-[13px] leading-5 text-faint">
                {isMe
                  ? "Добавьте пару слов о себе в настройках профиля."
                  : "Этот человек пока молчит о себе."}
              </p>
            )}

            <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
              <span>
                <span className="font-semibold text-ink">{stats.posts}</span>{" "}
                публикаций
              </span>
              <span>
                <span className="font-semibold text-ink">{stats.followers}</span>{" "}
                подписчиков
              </span>
              <span>
                <span className="font-semibold text-ink">{stats.following}</span>{" "}
                подписок
              </span>
              <span className="text-faint">с {joinedLabel}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-3.5 flex gap-1 rounded-full border border-line/70 bg-card/70 p-1">
        <ProfileTabLink
          href={`/u/${profile.username}`}
          active={tab === "posts"}
          label="Публикации"
          icon={<PulseIcon size={14} />}
        />
        <ProfileTabLink
          href={`/u/${profile.username}?tab=likes`}
          active={tab === "likes"}
          label="Лайки"
          icon={<span className="text-[13px] leading-none">♥</span>}
        />
        <ProfileTabLink
          href={`/u/${profile.username}?tab=reposts`}
          active={tab === "reposts"}
          label="Репосты"
          icon={<RepostIcon size={14} />}
        />
      </div>

      {posts.length > 0 ? (
        <div className="mt-3.5 flex flex-col gap-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<PulseIcon size={26} />}
          title={emptyTitle(tab)}
          description={emptyDescription(tab, isMe)}
          className="mt-3.5"
        />
      )}
    </>
  );
}

function ProfileTabLink({
  href,
  active,
  label,
  icon,
}: {
  href: string;
  active: boolean;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-medium transition-colors ${
        active
          ? "bg-accent text-[var(--color-accent-ink)]"
          : "text-[var(--color-muted)] hover:bg-white/[0.04] hover:text-ink"
      }`}
    >
      {icon}
      {label}
    </Link>
  );
}

function emptyTitle(tab: ProfileTab) {
  if (tab === "likes") {
    return "Лайков пока нет";
  }

  if (tab === "reposts") {
    return "Репостов пока нет";
  }

  return "Публикаций пока нет";
}

function emptyDescription(tab: ProfileTab, isMe: boolean) {
  if (tab === "likes") {
    return isMe
      ? "Поставьте лайк посту в ленте — он появится здесь."
      : "Этот человек ещё не отметил ни один пост.";
  }

  if (tab === "reposts") {
    return isMe
      ? "Нажмите «репост» под постом, чтобы сохранить его здесь."
      : "Этот человек ещё ничего не репостил.";
  }

  return isMe
    ? "Опубликуйте первую запись — она появится в профиле."
    : "Пока здесь тихо. Загляните позже.";
}

export function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="overflow-hidden rounded-[26px] border border-line/60 bg-card/60">
        <div className="h-[160px] skeleton" />
        <div className="px-5 pb-5">
          <div className="-mt-10 h-[84px] w-[84px] rounded-full border-4 border-card skeleton" />
          <div className="mt-3 h-6 w-44 rounded-full skeleton" />
          <div className="mt-2 h-3 w-28 rounded-full skeleton" />
          <div className="mt-4 h-3 w-64 rounded-full skeleton" />
        </div>
      </div>
      <div className="h-11 rounded-full border border-line/60 bg-card/60 skeleton" />
      <div className="h-[200px] rounded-[24px] border border-line/60 bg-card/60 skeleton" />
    </div>
  );
}
