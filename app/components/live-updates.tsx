"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const MESSAGE_SOUND = "/message-notification.mp3";

/**
 * Keeps counters in the shared shell fresh without polling. Realtime is only
 * available after the social migration is applied; without it the app simply
 * keeps the counters it rendered on the last navigation.
 */
export function LiveUpdates({ userId }: { userId: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // После перехода счётчики в шапке могли измениться (например, чат прочитан).
  useEffect(() => {
    window.dispatchEvent(new Event("pulse:badges"));
  }, [pathname]);

  const playMessageSound = useCallback(() => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    try {
      audio.muted = false;
      audio.currentTime = 0;
    } catch {
      // The stream may not be ready yet; play() below will handle it.
    }

    void audio.play().catch(() => {
      // Browsers can block audio until the first user gesture; a later message
      // will play normally once the page is unlocked.
    });
  }, []);

  useEffect(() => {
    if (!userId) {
      return;
    }

    // Unlock audio with the first interaction so a message that arrives before
    // any click can still be heard in browsers with strict autoplay policies.
    let unlocked = false;
    const audio = audioRef.current;

    function unlockAudio() {
      if (unlocked) {
        return;
      }

      unlocked = true;

      if (!audio) {
        return;
      }

      audio.muted = true;
      void audio
        .play()
        .then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
        })
        .catch(() => {
          audio.muted = false;
        });
    }

    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);

    const supabase = createClient();
    const channel = supabase
      .channel(`pulse-shell-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => router.refresh(),
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${userId}`,
        },
        () => {
          playMessageSound();
          router.refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        () => router.refresh(),
      )
      .subscribe();

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      void supabase.removeChannel(channel);

      audio?.pause();

      if (audio) {
        audio.currentTime = 0;
      }
    };
  }, [playMessageSound, router, userId]);

  return (
    <audio
      ref={audioRef}
      src={MESSAGE_SOUND}
      preload="auto"
      aria-hidden="true"
      className="hidden"
    />
  );
}
