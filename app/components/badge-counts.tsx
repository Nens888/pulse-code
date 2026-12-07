"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";

export type BadgeCounts = {
  notifications: number;
  messages: number;
};

const BadgeCountsContext = createContext<BadgeCounts | null>(null);

/** Живые счётчики непрочитанного; null — пока не пришёл первый ответ. */
export function useBadgeCounts(): BadgeCounts | null {
  return useContext(BadgeCountsContext);
}

/** Как часто обновляем счётчики, если Realtime недоступен. */
const POLL_INTERVAL = 15_000;

function parseCount(value: unknown): number {
  const number = Number(value);

  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

function parseCounts(data: Partial<BadgeCounts>): BadgeCounts {
  return {
    notifications: parseCount(data.notifications),
    messages: parseCount(data.messages),
  };
}

/**
 * Держит счётчики чатов и уведомлений в актуальном состоянии без перезагрузки
 * страницы: Realtime при новом сообщении, опрос раз в 15 секунд как запасной
 * вариант, плюс обновление при возврате на вкладку и смене маршрута.
 */
export function LiveBadgeCounts({ children }: { children: React.ReactNode }) {
  const [counts, setCounts] = useState<BadgeCounts | null>(null);

  const load = useCallback(async (): Promise<BadgeCounts | null> => {
    try {
      const response = await fetch("/api/badges", {
        cache: "no-store",
        credentials: "same-origin",
      });

      if (!response.ok) {
        return null;
      }

      return parseCounts((await response.json()) as Partial<BadgeCounts>);
    } catch {
      // Сеть моргнула — попробуем при следующем опросе.
      return null;
    }
  }, []);

  // Счётчики устаревают при смене маршрута (чат только что прочитан), при
  // возврате на вкладку и по таймеру — на случай, если Realtime недоступен.
  useEffect(() => {
    let cancelled = false;

    function apply(next: BadgeCounts | null) {
      if (!cancelled && next) {
        setCounts(next);
      }
    }

    function sync() {
      void load().then(apply);
    }

    void load().then(apply);

    function onVisible() {
      if (document.visibilityState === "visible") {
        sync();
      }
    }

    const interval = window.setInterval(onVisible, POLL_INTERVAL);

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onVisible);
    window.addEventListener("pulse:badges", sync);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onVisible);
      window.removeEventListener("pulse:badges", sync);
    };
  }, [load]);

  useEffect(() => {
    let cancelled = false;

    function apply(next: BadgeCounts | null) {
      if (!cancelled && next) {
        setCounts(next);
      }
    }

    const supabase = createClient();
    const channel = supabase
      .channel("pulse-badge-counts")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => void load().then(apply),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        () => void load().then(apply),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => void load().then(apply),
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [load]);

  return (
    <BadgeCountsContext.Provider value={counts}>
      {children}
    </BadgeCountsContext.Provider>
  );
}
