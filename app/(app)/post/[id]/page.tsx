import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getFeedPosts, getPostById } from "@/lib/posts";
import { PostCard } from "@/app/components/post-card";
import { ArrowLeftIcon, PulseIcon } from "@/app/components/icons";
import { VerifiedBadge } from "@/app/components/verified-badge";

export const metadata: Metadata = {
  title: "Пост",
  description: "Публикация в Pulse.",
};

export default function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PostSkeleton />}>
      <PostPageContent params={params} />
    </Suspense>
  );
}

async function PostPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <PostDetail postId={id} />;
}

async function PostDetail({ postId }: { postId: string }) {
  await connection();

  const [currentUser, post] = await Promise.all([
    getCurrentUser(),
    getPostById(postId),
  ]);

  if (!post) {
    notFound();
  }

  const more = post.author
    ? (await getFeedPosts({ authorId: post.author.id, limit: 5 }))
        .filter((item) => item.id !== post.id)
        .slice(0, 2)
    : [];

  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <Link
          href="/"
          className="flex h-9 items-center gap-1.5 rounded-full border border-line/70 bg-card/70 px-3 text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
        >
          <ArrowLeftIcon size={15} />
          В ленту
        </Link>
        <p className="text-[12px] text-faint">Пост</p>
      </div>

      <PostCard
        post={post}
        currentUser={currentUser}
        defaultOpenComments
      />

      {more.length > 0 ? (
        <section className="mt-5">
          <h2 className="mb-2.5 flex items-center gap-2 px-1 text-[13px] font-semibold text-[var(--color-soft)]">
            <PulseIcon size={15} className="text-accent" />
            Ещё от @{post.author?.username}
            {post.author?.isAdmin ? <VerifiedBadge size={13} /> : null}
          </h2>
          <div className="flex flex-col gap-3">
            {more.map((item) => (
              <PostCard
                key={item.id}
                post={item}
                currentUser={currentUser}
                compact
              />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

function PostSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-9 w-24 rounded-full skeleton" />
      <div className="rounded-[24px] border border-line/60 bg-card/60 p-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-full skeleton" />
          <div className="flex-1">
            <div className="h-3 w-36 rounded-full skeleton" />
            <div className="mt-2 h-2.5 w-24 rounded-full skeleton" />
          </div>
        </div>
        <div className="mt-4 h-3 w-full rounded-full skeleton" />
        <div className="mt-2 h-3 w-3/4 rounded-full skeleton" />
        <div className="mt-4 h-40 rounded-2xl skeleton" />
      </div>
    </div>
  );
}
