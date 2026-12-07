import Image from "next/image";
import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { Avatar } from "./avatar";
import { BellIcon, SearchIcon } from "./icons";
import { ThemeToggle } from "./theme";
import { UnreadBadge } from "./unread-badge";

export function TopBarSkeleton() {
  return (
    <div aria-hidden="true" className="mb-4 px-1 py-2.5">
      <div className="flex items-center gap-2.5">
        <div className="h-9 w-9 shrink-0 rounded-full skeleton lg:hidden" />
        <div className="h-9 min-w-0 flex-1 rounded-full skeleton" />
        <div className="h-10 w-10 shrink-0 rounded-full skeleton" />
        <div className="h-10 w-10 shrink-0 rounded-full skeleton" />
        <div className="h-[38px] w-[38px] shrink-0 rounded-full skeleton" />
      </div>
    </div>
  );
}

export function TopBar({
  user,
  notificationCount,
}: {
  user: SessionUser | null;
  notificationCount: number;
}) {
  const displayName = user?.displayName ?? "Профиль";
  const profileHref = user ? `/u/${user.username}` : "/login";

  return (
    <div className="mb-4 px-1 py-2.5">
      <div className="flex items-center gap-2.5">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 lg:hidden"
          aria-label="Pulse — на главную"
        >
          <Image
            src="/logo.png"
            alt=""
            width={886}
            height={880}
            className="brand-glow h-9 w-9"
          />
          <span className="font-display text-[23px] font-semibold leading-none text-ink">
            Pulse
          </span>
        </Link>

        <form
          action="/search"
          method="get"
          className="ml-auto hidden min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line/70 bg-card/80 px-4 py-2 transition-colors focus-within:border-accent/50 sm:flex"
        >
          <SearchIcon size={18} className="shrink-0 text-faint" />
          <label htmlFor="top-search" className="sr-only">
            Поиск по людям и постам
          </label>
          <input
            id="top-search"
            name="q"
            type="search"
            autoComplete="off"
            placeholder="Люди, @username или слова из постов"
            className="h-6 min-w-0 flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-faint"
          />
        </form>

        <Link
          href="/search"
          aria-label="Поиск"
          className="ml-auto grid h-10 w-10 place-items-center rounded-full border border-line/70 bg-card/70 text-soft transition-colors hover:border-accent/40 hover:text-accent sm:hidden"
        >
          <SearchIcon size={19} />
        </Link>

        <Link
          href="/notifications"
          aria-label="Уведомления"
          className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line/70 bg-card/70 text-soft transition-colors hover:border-accent/40 hover:text-accent"
        >
          <BellIcon size={19} />
          <UnreadBadge
            kind="notifications"
            fallback={notificationCount}
            className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10.5px] font-bold leading-none text-[var(--color-accent-ink)]"
          />
        </Link>

        <ThemeToggle />

        <Link
          href={profileHref}
          aria-label="Мой профиль"
          className="shrink-0 rounded-full ring-2 ring-transparent transition-all hover:ring-accent/40"
        >
          <Avatar
            src={user?.avatarUrl}
            alt={displayName}
            name={displayName}
            size={38}
          />
        </Link>
      </div>
    </div>
  );
}
