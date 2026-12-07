import type { Metadata } from "next";
import { Suspense } from "react";
import { Feed, FeedSkeleton } from "@/app/components/feed";

export const metadata: Metadata = {
  title: "Лента",
  description: "Свежие посты, тренды и разговоры в Pulse.",
};

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <Feed searchParams={searchParams} />
    </Suspense>
  );
}
