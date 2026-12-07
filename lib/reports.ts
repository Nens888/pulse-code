import { formatRelativeTime } from "@/lib/format";
import {
  isReportReason,
  reportReasonLabel,
  type ReportReason,
} from "@/lib/report-reasons";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

type ReportProfileRow = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
};

type ReportPostRow = {
  id: string;
  content: string;
  media_urls: string[] | null;
  created_at: string;
  author: ReportProfileRow | ReportProfileRow[] | null;
};

type ReportRow = {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  reporter: ReportProfileRow | ReportProfileRow[] | null;
  post: ReportPostRow | ReportPostRow[] | null;
};

export type ReportAuthor = {
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type ReportedPost = {
  id: string;
  preview: string;
  mediaCount: number;
  timeLabel: string;
  author: ReportAuthor | null;
};

export type PostReport = {
  id: string;
  reason: ReportReason;
  reasonLabel: string;
  details: string | null;
  status: string;
  timeLabel: string;
  reporter: ReportAuthor;
  post: ReportedPost | null;
};

export type PostReportsResult = {
  available: boolean;
  reports: PostReport[];
};

function first<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function toAuthor(profile: ReportProfileRow | null): ReportAuthor | null {
  if (!profile) {
    return null;
  }

  return {
    username: profile.username,
    displayName: profile.display_name?.trim() || profile.username,
    avatarUrl: profile.avatar_url,
  };
}

function postPreview(content: string, mediaUrls: string[]): string {
  const text = content.trim().replace(/\s+/g, " ");

  if (text) {
    return text.length > 180 ? `${text.slice(0, 180)}…` : text;
  }

  return mediaUrls.length > 0 ? "Пост с изображением" : "Пост без текста";
}

/**
 * Жалобы для админ-панели. Если миграция ещё не применена, возвращаем
 * `available: false`, чтобы панель показала подсказку вместо ошибки.
 */
export async function getPostReports(limit = 80): Promise<PostReportsResult> {
  if (!isSupabaseConfigured()) {
    return { available: false, reports: [] };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("post_reports")
    .select(
      `
        id,
        reason,
        details,
        status,
        created_at,
        reporter:profiles!post_reports_reporter_id_fkey(id, username, display_name, avatar_url),
        post:posts!post_reports_post_id_fkey(
          id,
          content,
          media_urls,
          created_at,
          author:profiles!posts_author_id_fkey(id, username, display_name, avatar_url)
        )
      `,
    )
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<ReportRow[]>();

  if (error || !data) {
    return { available: false, reports: [] };
  }

  return {
    available: true,
    reports: data.map((row) => {
      const post = first(row.post);
      const reporter = first(row.reporter);
      const reason = isReportReason(row.reason) ? row.reason : "other";
      const mediaUrls = post?.media_urls ?? [];

      return {
        id: row.id,
        reason,
        reasonLabel: reportReasonLabel(reason),
        details: row.details?.trim() || null,
        status: row.status,
        timeLabel: formatRelativeTime(row.created_at),
        reporter: toAuthor(reporter) ?? {
          username: "user",
          displayName: "Пользователь",
          avatarUrl: null,
        },
        post: post
          ? {
              id: post.id,
              preview: postPreview(post.content, mediaUrls),
              mediaCount: mediaUrls.length,
              timeLabel: formatRelativeTime(post.created_at),
              author: toAuthor(first(post.author)),
            }
          : null,
      } satisfies PostReport;
    }),
  };
}
