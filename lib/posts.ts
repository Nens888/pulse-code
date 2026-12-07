import { getCurrentUser } from "@/lib/auth";
import { formatRelativeTime } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type PostAuthor = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
};

export type FeedCommentReply = {
  id: string;
  authorName: string;
  content: string;
};

export type FeedComment = {
  id: string;
  content: string;
  timeLabel: string;
  author: PostAuthor | null;
  replyTo: FeedCommentReply | null;
};

export type FeedPost = {
  id: string;
  content: string;
  mediaUrls: string[];
  timeLabel: string;
  author: PostAuthor | null;
  likeCount: number;
  likedByMe: boolean;
  repostCount: number;
  repostedByMe: boolean;
  comments: FeedComment[];
  commentCount: number;
};

type ProfileRow = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  is_admin: boolean | null;
};

type CommentRow = {
  id: string;
  content: string;
  created_at: string;
  reply_to_id?: string | null;
  author: ProfileRow | ProfileRow[] | null;
};

type PostRow = {
  id: string;
  author_id: string;
  content: string;
  media_urls: string[] | null;
  created_at: string;
  author: ProfileRow | ProfileRow[] | null;
  likes: { user_id: string }[] | null;
  reposts: { user_id: string }[] | null;
  comments: CommentRow[] | null;
};

function postSelect({
  reposts,
  replies,
}: {
  reposts: boolean;
  replies: boolean;
}) {
  const commentFields = `
    id,
    content,
    created_at,
    ${replies ? "reply_to_id," : ""}
    author:profiles!comments_author_id_fkey(id, username, display_name, avatar_url, is_admin)
  `;

  return `
    id,
    author_id,
    content,
    media_urls,
    created_at,
    author:profiles!posts_author_id_fkey(id, username, display_name, avatar_url, is_admin),
    ${reposts ? "reposts(user_id)," : ""}
    likes(user_id),
    comments(${commentFields})
  `;
}

function first<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function toAuthor(profile: ProfileRow | null, fallbackId: string): PostAuthor {
  if (!profile) {
    return {
      id: fallbackId,
      username: "user",
      displayName: "Пользователь",
      avatarUrl: null,
      isAdmin: false,
    };
  }

  return {
    id: profile.id,
    username: profile.username,
    displayName: profile.display_name?.trim() || profile.username,
    avatarUrl: profile.avatar_url,
    isAdmin: Boolean(profile.is_admin),
  };
}

export function mapPostRows(rows: PostRow[], viewerId: string | null): FeedPost[] {
  return rows.map((row) => {
    const likes = row.likes ?? [];
    const reposts = row.reposts ?? [];
    const comments = [...(row.comments ?? [])].sort((a, b) =>
      a.created_at.localeCompare(b.created_at),
    );
    const commentsById = new Map(
      comments.map((comment) => [comment.id, comment]),
    );

    return {
      id: row.id,
      content: row.content,
      mediaUrls: row.media_urls ?? [],
      timeLabel: formatRelativeTime(row.created_at),
      author: toAuthor(first(row.author), row.author_id),
      likeCount: likes.length,
      likedByMe: Boolean(viewerId) && likes.some((like) => like.user_id === viewerId),
      repostCount: reposts.length,
      repostedByMe:
        Boolean(viewerId) && reposts.some((repost) => repost.user_id === viewerId),
      commentCount: comments.length,
      comments: comments.map((comment) => {
        const target = comment.reply_to_id
          ? commentsById.get(comment.reply_to_id) ?? null
          : null;

        return {
          id: comment.id,
          content: comment.content,
          timeLabel: formatRelativeTime(comment.created_at),
          author: toAuthor(first(comment.author), "user"),
          replyTo: target
            ? {
                id: target.id,
                authorName: toAuthor(first(target.author), "user").displayName,
                content: target.content,
              }
            : null,
        };
      }),
    };
  });
}

async function fetchPostRows(options: {
  authorId?: string;
  postIds?: string[];
  limit?: number;
  query?: string;
}): Promise<FeedPost[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const viewer = await getCurrentUser();
  const supabase = await createClient();
  const limit = options.limit ?? 30;

  const build = (withReposts: boolean, withReplies: boolean) => {
    const query = supabase
      .from("posts")
      .select(postSelect({ reposts: withReposts, replies: withReplies }))
      .order("created_at", { ascending: false })
      .order("created_at", { referencedTable: "comments", ascending: true })
      .limit(limit);

    if (options.authorId) {
      return query.eq("author_id", options.authorId);
    }

    if (options.postIds) {
      return query.in("id", options.postIds);
    }

    if (options.query) {
      return query.ilike("content", `%${options.query}%`);
    }

    return query;
  };

  let { data, error } = await build(true, true).returns<PostRow[]>();

  // The reply column and the reposts table ship with their own migrations.
  // Keep the feed alive before they are applied instead of returning nothing.
  if (error) {
    const withoutReplies = await build(true, false).returns<PostRow[]>();
    data = withoutReplies.data as PostRow[] | null;
    error = withoutReplies.error;
  }

  if (error) {
    const withoutReposts = await build(false, false).returns<PostRow[]>();
    data = withoutReposts.data as PostRow[] | null;
    error = withoutReposts.error;
  }

  if (error || !data) {
    return [];
  }

  return mapPostRows(data, viewer?.id ?? null);
}

export async function getFeedPosts(options: {
  authorId?: string;
  limit?: number;
} = {}): Promise<FeedPost[]> {
  return fetchPostRows(options);
}

export async function getPostById(postId: string): Promise<FeedPost | null> {
  const posts = await fetchPostRows({ postIds: [postId], limit: 1 });

  return posts[0] ?? null;
}

export async function getLikedPosts(userId: string, limit = 30): Promise<FeedPost[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("likes")
    .select("post_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data || data.length === 0) {
    return [];
  }

  const order = new Map(data.map((like, index) => [like.post_id, index]));
  const posts = await fetchPostRows({
    postIds: data.map((like) => like.post_id),
    limit,
  });

  return posts.sort(
    (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
  );
}

export async function getRepostedPosts(userId: string, limit = 30): Promise<FeedPost[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reposts")
    .select("post_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data || data.length === 0) {
    return [];
  }

  const order = new Map(data.map((repost, index) => [repost.post_id, index]));
  const posts = await fetchPostRows({
    postIds: data.map((repost) => repost.post_id),
    limit,
  });

  return posts.sort(
    (a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
  );
}

export async function searchPosts(query: string, limit = 20): Promise<FeedPost[]> {
  const trimmed = query.trim();

  if (!trimmed) {
    return [];
  }

  return fetchPostRows({ query: trimmed, limit });
}
