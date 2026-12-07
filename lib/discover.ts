import { getFeedPosts, type FeedPost } from "@/lib/posts";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const STOPWORDS = new Set([
  "этот",
  "эта",
  "эти",
  "этого",
  "когда",
  "чтобы",
  "потому",
  "который",
  "которая",
  "которые",
  "также",
  "очень",
  "просто",
  "может",
  "можно",
  "будет",
  "было",
  "есть",
  "как-то",
  "такой",
  "такая",
  "такие",
  "сегодня",
  "завтра",
  "вчера",
  "сейчас",
  "потом",
  "после",
  "перед",
  "между",
  "через",
  "только",
  "даже",
  "если",
  "пока",
  "уже",
  "ещё",
  "еще",
  "себя",
  "свой",
  "свои",
  "весь",
  "всё",
  "все",
  "что-то",
  "этом",
]);

export type Trend = {
  tag: string;
  count: number;
};

export async function getTrends(limit = 6): Promise<Trend[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select("content")
    .order("created_at", { ascending: false })
    .limit(120);

  if (error || !data) {
    return [];
  }

  const counts = new Map<string, number>();
  const hashtagPattern = /#([\p{L}\p{N}_]{2,30})/gu;
  const wordPattern = /[\p{L}\p{N}]{4,24}/gu;

  for (const post of data) {
    const hashtags = new Set<string>();

    for (const match of post.content.matchAll(hashtagPattern)) {
      const tag = match[1].toLowerCase();

      hashtags.add(tag);
      counts.set(tag, (counts.get(tag) ?? 0) + 2);
    }

    for (const match of post.content.toLowerCase().matchAll(wordPattern)) {
      const word = match[0];

      if (STOPWORDS.has(word) || hashtags.has(word)) {
        continue;
      }

      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

export async function getPopularPosts(limit = 5): Promise<FeedPost[]> {
  const posts = await getFeedPosts({ limit: 80 });

  return [...posts]
    .sort((a, b) => {
      const scoreA =
        a.likeCount * 3 + a.commentCount * 2 + a.repostCount * 2;
      const scoreB =
        b.likeCount * 3 + b.commentCount * 2 + b.repostCount * 2;

      return scoreB - scoreA;
    })
    .slice(0, limit);
}

