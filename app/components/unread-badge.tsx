"use client";

import { useBadgeCounts, type BadgeCounts } from "./badge-counts";

/** Кружок с числом непрочитанного, который сам обновляется через LiveBadgeCounts. */
export function UnreadBadge({
  kind,
  fallback = 0,
  className = "",
}: {
  kind: keyof BadgeCounts;
  fallback?: number;
  className?: string;
}) {
  const counts = useBadgeCounts();
  const value = counts?.[kind] ?? fallback;

  if (value <= 0) {
    return null;
  }

  return <span className={className}>{value > 99 ? "99+" : value}</span>;
}
