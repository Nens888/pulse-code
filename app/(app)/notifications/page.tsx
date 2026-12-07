import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
} from "@/lib/notifications";
import { EmptyState } from "@/app/components/empty-state";
import { BellIcon } from "@/app/components/icons";
import { NotificationRow } from "@/app/components/notification-row";
import { NotificationTools } from "@/app/components/notification-tools";
import { NotificationsSeen } from "@/app/components/notifications-seen";

export const metadata: Metadata = {
  title: "Уведомления",
  description: "Лайки, комментарии, репосты и подписки в Pulse.",
};

export default function NotificationsPage() {
  return (
    <>
      <header className="mb-3.5 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-accent">
            <BellIcon size={13} /> События
          </p>
          <h1 className="mt-1 font-display text-[32px] font-semibold leading-none text-ink sm:text-[36px]">
            Уведомления
          </h1>
          <p className="mt-1 text-[12.5px] text-muted">
            Всё, что произошло, пока вас не было.
          </p>
        </div>
      </header>

      <Suspense fallback={<NotificationsSkeleton />}>
        <NotificationsContent />
      </Suspense>
    </>
  );
}

async function NotificationsContent() {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    return (
      <EmptyState
        icon={<BellIcon size={26} />}
        title="Войдите в аккаунт"
        description="Уведомления доступны авторизованным пользователям."
      />
    );
  }

  const unreadBefore = await getUnreadNotificationCount(user.id);

  if (unreadBefore > 0) {
    await markAllNotificationsRead(user.id);
  }

  const notifications = await getNotifications(user.id);

  if (notifications.length === 0) {
    return (
      <>
        <NotificationsSeen refresh={unreadBefore > 0} />
        <EmptyState
          icon={<BellIcon size={26} />}
          title="Пока ничего не произошло"
          description="Лайки, комментарии, репосты и новые подписчики появятся здесь."
        />
      </>
    );
  }

  return (
    <>
      <NotificationsSeen refresh={unreadBefore > 0} />
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <p className="text-[11.5px] text-faint">Все уведомления прочитаны</p>
        <NotificationTools unreadCount={0} total={notifications.length} />
      </div>

      <div className="overflow-hidden rounded-[24px] border border-line/70 bg-card/80">
        {notifications.map((item, index) => (
          <div
            key={item.id}
            className={index > 0 ? "border-t border-line/50" : ""}
          >
            <NotificationRow item={item} />
          </div>
        ))}
      </div>
    </>
  );
}

function NotificationsSkeleton() {
  return (
    <div className="overflow-hidden rounded-[24px] border border-line/60 bg-card/60">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className={`flex items-start gap-3 px-3.5 py-3.5 ${
            index > 0 ? "border-t border-line/40" : ""
          }`}
        >
          <div className="h-11 w-11 rounded-full skeleton" />
          <div className="flex-1">
            <div className="h-3 w-48 rounded-full skeleton" />
            <div className="mt-2 h-2.5 w-32 rounded-full skeleton" />
          </div>
        </div>
      ))}
    </div>
  );
}
