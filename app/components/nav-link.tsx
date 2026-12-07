"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useBadgeCounts, type BadgeCounts } from "./badge-counts";

export function NavLink({
  href,
  label,
  icon,
  badge,
  badgeKind,
  exact = false,
  compact = false,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  badge?: number;
  badgeKind?: keyof BadgeCounts;
  exact?: boolean;
  compact?: boolean;
}) {
  const pathname = usePathname();
  const counts = useBadgeCounts();
  const count = badgeKind ? counts?.[badgeKind] ?? badge ?? 0 : badge ?? 0;
  const root = href === "/" || href === "/profile";
  const active = exact || root
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center font-medium transition-all ${
        compact
          ? "h-12 flex-1 flex-col justify-center gap-0.5 rounded-xl px-1 text-[10px]"
          : "h-[46px] gap-3 rounded-2xl px-3.5 text-[14.5px]"
      } ${
        active
          ? "bg-active text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]"
          : "text-[var(--color-muted)] hover:bg-white/[0.04] hover:text-ink"
      }`}
    >
      <span
        className={`grid shrink-0 place-items-center transition-colors ${
          active
            ? "text-accent"
            : "text-[var(--color-muted)] group-hover:text-accent-soft"
        }`}
      >
        {icon}
      </span>
      <span className="truncate">{label}</span>
      {count > 0 ? (
        <span
          className={`grid h-[19px] min-w-[19px] place-items-center rounded-full bg-accent px-1 text-[10.5px] font-bold leading-none text-[var(--color-accent-ink)] ${
            compact ? "absolute right-2 top-1" : "ml-auto"
          }`}
        >
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
