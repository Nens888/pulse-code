"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Notifications are marked read on the server while the page renders. A single
 * refresh afterwards keeps the shell counters (sidebar, top bar, mobile nav)
 * in sync without revalidating during render.
 */
export function NotificationsSeen({ refresh }: { refresh: boolean }) {
  const router = useRouter();
  const done = useRef(false);

  useEffect(() => {
    if (!refresh || done.current) {
      return;
    }

    done.current = true;
    router.refresh();
  }, [refresh, router]);

  return null;
}
