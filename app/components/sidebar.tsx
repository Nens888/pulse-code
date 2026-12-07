import Image from "next/image";
import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { AccountSwitcher } from "./account-switcher";
import { Avatar } from "./avatar";
import {
  AiIcon,
  BellIcon,
  ChatIcon,
  CompassIcon,
  ComposeIcon,
  HomeIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  SparkleIcon,
  UserIcon,
} from "./icons";
import { NavLink } from "./nav-link";
import { VerifiedBadge } from "./verified-badge";

export function SidebarSkeleton() {
  return (
    <aside
      aria-hidden="true"
      className="sticky top-4 hidden h-[calc(100vh-2rem)] min-h-[560px] flex-col self-start lg:flex"
    >
      <div className="flex items-center gap-3 px-3 py-2">
        <div className="h-11 w-11 rounded-full skeleton" />
        <div className="h-6 w-24 rounded-full skeleton" />
      </div>
      <div className="mt-5 flex flex-col gap-2 px-1.5">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => (
          <div key={index} className="h-11 rounded-2xl skeleton" />
        ))}
      </div>
      <div className="mt-5 h-11 rounded-full skeleton" />
      <div className="mt-auto h-[86px] rounded-2xl skeleton" />
    </aside>
  );
}

export function Sidebar({
  user,
  notificationCount,
  messageCount,
}: {
  user: SessionUser | null;
  notificationCount: number;
  messageCount: number;
}) {
  const displayName = user?.displayName ?? "Гость";
  const username = user?.username ?? "pulse";
  const avatarSrc = user ? user.avatarUrl : null;

  return (
    <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] min-h-[560px] self-start lg:flex lg:flex-col">
      <Link
        href="/"
        className="group flex items-center gap-3 px-3 py-2"
        aria-label="Pulse — на главную"
      >
        <Image
          src="/logo.png"
          alt=""
          width={886}
          height={880}
          preload
          className="brand-glow h-11 w-11 transition-transform group-hover:rotate-6"
        />
        <span className="font-display text-[27px] font-semibold leading-none tracking-[-0.01em] text-ink">
          Pulse
        </span>
      </Link>

      <nav className="mt-5 flex flex-col gap-1" aria-label="Основная навигация">
        <NavLink href="/" label="Лента" icon={<HomeIcon size={23} />} exact />
        <NavLink
          href="/interesting"
          label="Интересное"
          icon={<CompassIcon size={23} />}
        />
        <NavLink
          href="/chats"
          label="Чаты"
          icon={<ChatIcon size={23} />}
          badge={messageCount}
          badgeKind="messages"
        />
        <NavLink
          href="/notifications"
          label="Уведомления"
          icon={<BellIcon size={23} />}
          badge={notificationCount}
          badgeKind="notifications"
        />
        <NavLink href="/search" label="Поиск" icon={<SearchIcon size={23} />} />
        <NavLink href="/ai" label="Pulse AI" icon={<AiIcon size={23} />} />
        <NavLink
          href={user ? `/u/${user.username}` : "/profile"}
          label="Профиль"
          icon={<UserIcon size={23} />}
          exact
        />
        <NavLink
          href="/settings"
          label="Настройки"
          icon={<SettingsIcon size={23} />}
        />
        {user?.isAdmin ? (
          <NavLink
            href="/admin"
            label="Админ-панель"
            icon={<ShieldIcon size={23} />}
          />
        ) : null}
        <NavLink
          href="/changelog"
          label="Новое"
          icon={<SparkleIcon size={23} />}
        />
      </nav>

      <Link
        href="/#compose"
        className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-4 text-[14px] font-bold text-[var(--color-accent-ink)] shadow-[0_12px_32px_-12px_var(--accent-glow)] transition-all hover:bg-accent-soft"
      >
        <ComposeIcon size={18} />
        Написать
      </Link>

      <div className="mt-auto rounded-2xl border border-line/60 bg-card/70 p-2">
        <div className="flex items-center gap-1">
          <Link
            href={user ? `/u/${user.username}` : "/login"}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition-colors hover:bg-white/[0.04]"
          >
            <Avatar
              src={avatarSrc}
              alt={displayName}
              name={displayName}
              size={38}
              online={Boolean(user)}
            />
            <span className="min-w-0 flex-1">
              <span className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-semibold text-ink">
                <span className="truncate">{displayName}</span>
                {user?.isAdmin ? <VerifiedBadge size={13} /> : null}
              </span>
              <span className="block truncate text-[11.5px] text-muted">
                @{username}
              </span>
            </span>
          </Link>

          <Link
            href="/settings"
            aria-label="Настройки"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-accent"
          >
            <SettingsIcon size={17} />
          </Link>

          <AccountSwitcher user={user} />
        </div>
      </div>
    </aside>
  );
}
