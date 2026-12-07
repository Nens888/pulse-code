import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getBadgeCounts } from "@/lib/notifications";
import { LiveBadgeCounts } from "./badge-counts";
import { LiveUpdates } from "./live-updates";
import { MobileNav } from "./mobile-nav";
import { RightRail, RightRailSkeleton } from "./right-rail";
import { Sidebar, SidebarSkeleton } from "./sidebar";
import { TopBar, TopBarSkeleton } from "./top-bar";

async function SidebarSlot() {
  await connection();

  const user = await getCurrentUser();
  const badges = await getBadgeCounts(user?.id ?? null);

  return (
    <Sidebar
      user={user}
      notificationCount={badges.notifications}
      messageCount={badges.messages}
    />
  );
}

async function TopBarSlot() {
  await connection();

  const user = await getCurrentUser();
  const badges = await getBadgeCounts(user?.id ?? null);

  return (
    <TopBar user={user} notificationCount={badges.notifications} />
  );
}

async function MobileNavSlot() {
  await connection();

  const user = await getCurrentUser();
  const badges = await getBadgeCounts(user?.id ?? null);

  return (
    <MobileNav
      username={user?.username ?? null}
      notificationCount={badges.notifications}
      messageCount={badges.messages}
    />
  );
}

async function LiveUpdatesSlot() {
  await connection();

  const user = await getCurrentUser();

  return <LiveUpdates userId={user?.id ?? null} />;
}

function MobileNavFallback() {
  return (
    <nav
      aria-hidden="true"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-panel/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto flex max-w-[560px] items-center gap-1">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="h-12 flex-1 rounded-xl skeleton" />
        ))}
      </div>
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <LiveBadgeCounts>
      <div className="min-h-screen">
        <div className="mx-auto w-full max-w-[1540px] px-3 sm:px-5 lg:px-6 xl:px-8">
          <div className="grid grid-cols-1 gap-x-5 pb-24 pt-3 lg:grid-cols-[228px_minmax(0,1fr)] lg:gap-x-6 lg:pb-6 xl:grid-cols-[236px_minmax(0,720px)_320px] min-[1280px]:grid-cols-[240px_minmax(0,740px)_330px] min-[1280px]:gap-x-6 min-[1440px]:grid-cols-[250px_minmax(0,760px)_350px] min-[1440px]:gap-x-7 min-[1560px]:grid-cols-[260px_minmax(0,780px)_370px]">
            <Suspense fallback={<SidebarSkeleton />}>
              <SidebarSlot />
            </Suspense>

            <main className="min-w-0">
              <Suspense fallback={<TopBarSkeleton />}>
                <TopBarSlot />
              </Suspense>
              {children}
            </main>

            <Suspense fallback={<RightRailSkeleton />}>
              <RightRail />
            </Suspense>
          </div>
        </div>

        <Suspense fallback={<MobileNavFallback />}>
          <MobileNavSlot />
        </Suspense>

        <Suspense fallback={null}>
          <LiveUpdatesSlot />
        </Suspense>
      </div>
    </LiveBadgeCounts>
  );
}
