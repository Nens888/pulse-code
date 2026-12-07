import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import type { FeedPost } from "@/lib/posts";
import { Avatar } from "./avatar";
import { PostActions } from "./post-actions";
import { PostMedia } from "./post-media";
import { PostMenu } from "./post-menu";
import { VerifiedBadge } from "./verified-badge";

export function PostCard({
  post,
  currentUser,
  defaultOpenComments = false,
  compact = false,
}: {
  post: FeedPost;
  currentUser: SessionUser | null;
  defaultOpenComments?: boolean;
  compact?: boolean;
}) {
  const authorName = post.author?.displayName ?? "Пользователь";
  const authorUsername = post.author?.username ?? "user";
  const authorHref = `/u/${authorUsername}`;
  const postHref = `/post/${post.id}`;
  const canDelete = Boolean(
    currentUser && post.author && currentUser.id === post.author.id,
  );

  return (
    <article
      className={`group ui-surface relative rounded-[24px] border border-line/70 bg-card/85 transition-colors hover:border-[var(--color-line-strong)] ${
        compact ? "p-3.5" : "p-4 sm:p-[18px]"
      }`}
    >
      <header className="flex items-start gap-3">
        <Link href={authorHref} className="shrink-0 rounded-full">
          <Avatar
            src={post.author?.avatarUrl}
            alt={authorName}
            name={authorName}
            size={compact ? 40 : 46}
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <Link
                href={authorHref}
                className="max-w-full truncate text-[14.5px] font-semibold text-ink transition-colors hover:text-accent-soft"
              >
                {authorName}
              </Link>
              {post.author?.isAdmin ? (
                <VerifiedBadge size={14} className="self-center" />
              ) : null}
              <span className="truncate text-[12.5px] text-muted">
                @{authorUsername}
              </span>
              <Link
                href={postHref}
                className="text-[11.5px] text-faint transition-colors hover:text-accent"
                title="Открыть пост"
              >
                · {post.timeLabel}
              </Link>
            </div>

            <PostMenu
              postId={post.id}
              canDelete={canDelete}
              canReport={Boolean(currentUser)}
            />
          </div>

          {post.content ? (
            <Link href={postHref} className="mt-1.5 block">
              <p className="whitespace-pre-wrap break-words text-[14.5px] leading-[1.45rem] text-[var(--color-soft)]">
                {post.content}
              </p>
            </Link>
          ) : null}

          {post.mediaUrls.length > 0 ? (
            <div className="mt-3">
              <PostMedia urls={post.mediaUrls} expandable />
            </div>
          ) : null}
        </div>
      </header>

      <PostActions
        postId={post.id}
        liked={post.likedByMe}
        likeCount={post.likeCount}
        reposted={post.repostedByMe}
        repostCount={post.repostCount}
        initialComments={post.comments}
        currentUser={currentUser}
        defaultOpenComments={defaultOpenComments}
      />
    </article>
  );
}
