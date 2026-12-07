"use client";

import { NavLink } from "./nav-link";
import {
  AiIcon,
  BellIcon,
  ChatIcon,
  CompassIcon,
  HomeIcon,
  UserIcon,
} from "./icons";

export function MobileNav({
  username,
  notificationCount,
  messageCount,
}: {
  username: string | null;
  notificationCount: number;
  messageCount: number;
}) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-panel/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden"
      aria-label="Основная навигация"
    >
      <div className="mx-auto flex max-w-[560px] items-center gap-1">
        <NavLink href="/" label="Лента" icon={<HomeIcon size={21} />} exact compact />
        <NavLink
          href="/interesting"
          label="Интересное"
          icon={<CompassIcon size={21} />}
          compact
        />
        <NavLink
          href="/chats"
          label="Чаты"
          icon={<ChatIcon size={21} />}
          badge={messageCount}
          badgeKind="messages"
          compact
        />
        <NavLink
          href="/notifications"
          label="События"
          icon={<BellIcon size={21} />}
          badge={notificationCount}
          badgeKind="notifications"
          compact
        />
        <NavLink href="/ai" label="AI" icon={<AiIcon size={21} />} compact />
        <NavLink
          href={username ? `/u/${username}` : "/profile"}
          label="Профиль"
          icon={<UserIcon size={21} />}
          exact
          compact
        />
      </div>
    </nav>
  );
}
