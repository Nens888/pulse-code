import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type PublicProfile = {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  isAdmin: boolean;
  createdAt: string;
};

export type ProfileStats = {
  posts: number;
  followers: number;
  following: number;
};

type ProfileRow = {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  is_admin: boolean | null;
  created_at: string;
};

export function mapProfile(row: ProfileRow): PublicProfile {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name?.trim() || row.username,
    bio: row.bio?.trim() || null,
    avatarUrl: row.avatar_url,
    coverUrl: row.cover_url,
    isAdmin: Boolean(row.is_admin),
    createdAt: row.created_at,
  };
}

export function normalizeUsername(value: string) {
  return value.trim().replace(/^@+/, "").toLowerCase();
}

export async function getProfileByUsername(
  rawUsername: string,
): Promise<PublicProfile | null> {
  const username = normalizeUsername(rawUsername);

  if (!username || !isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, bio, avatar_url, cover_url, is_admin, created_at",
    )
    .eq("username", username)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapProfile(data);
}

export async function getProfileById(
  userId: string,
): Promise<PublicProfile | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, bio, avatar_url, cover_url, is_admin, created_at",
    )
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapProfile(data);
}

export async function getProfileStats(userId: string): Promise<ProfileStats> {
  if (!isSupabaseConfigured()) {
    return { posts: 0, followers: 0, following: 0 };
  }

  const supabase = await createClient();

  const [posts, followers, following] = await Promise.all([
    supabase
      .from("posts")
      .select("*", { count: "exact", head: true })
      .eq("author_id", userId),
    supabase
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("following_id", userId),
    supabase
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", userId),
  ]);

  return {
    posts: posts.count ?? 0,
    followers: followers.count ?? 0,
    following: following.count ?? 0,
  };
}

export async function isFollowing(
  followerId: string | null,
  followingId: string,
): Promise<boolean> {
  if (!followerId || followerId === followingId || !isSupabaseConfigured()) {
    return false;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", followerId)
    .eq("following_id", followingId)
    .maybeSingle();

  return Boolean(data);
}

export type PersonCard = PublicProfile & {
  isFollowing: boolean;
  followers: number;
};

async function decoratePeople(
  rows: ProfileRow[],
  viewerId: string | null,
): Promise<PersonCard[]> {
  if (rows.length === 0) {
    return [];
  }

  const supabase = await createClient();
  const ids = rows.map((row) => row.id);

  const [followsResult, viewerFollowsResult] = await Promise.all([
    supabase
      .from("follows")
      .select("following_id")
      .in("following_id", ids),
    viewerId
      ? supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", viewerId)
          .in("following_id", ids)
      : Promise.resolve({ data: [] as { following_id: string }[] }),
  ]);

  const counts = new Map<string, number>();

  for (const follow of followsResult.data ?? []) {
    counts.set(follow.following_id, (counts.get(follow.following_id) ?? 0) + 1);
  }

  const following = new Set(
    (viewerFollowsResult.data ?? []).map((follow) => follow.following_id),
  );

  return rows.map((row) => ({
    ...mapProfile(row),
    isFollowing: following.has(row.id),
    followers: counts.get(row.id) ?? 0,
  }));
}

export async function getFollowSuggestions(
  viewerId: string | null,
  limit = 4,
): Promise<PersonCard[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  let excluded = new Set<string>();

  if (viewerId) {
    excluded.add(viewerId);

    const { data: follows } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", viewerId);

    excluded = new Set([
      ...excluded,
      ...(follows ?? []).map((follow) => follow.following_id),
    ]);
  }

  let query = supabase
    .from("profiles")
    .select(
      "id, username, display_name, bio, avatar_url, cover_url, is_admin, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(limit + excluded.size);

  if (excluded.size > 0) {
    query = query.not("id", "in", `(${Array.from(excluded).join(",")})`);
  }

  const { data, error } = await query;

  if (error || !data) {
    return [];
  }

  return decoratePeople(data.slice(0, limit), viewerId);
}

export async function searchPeople(
  rawQuery: string,
  limit = 12,
): Promise<PersonCard[]> {
  const query = rawQuery.trim().replace(/^@+/, "");

  if (!query || !isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const viewer = await getCurrentUser();
  const escaped = query.replace(/[%_]/g, (match) => `\\${match}`);

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, bio, avatar_url, cover_url, is_admin, created_at",
    )
    .or(
      `username.ilike.%${escaped}%,display_name.ilike.%${escaped}%`,
    )
    .order("username", { ascending: true })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  return decoratePeople(data, viewer?.id ?? null);
}

export async function getFollowerIds(userId: string): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("following_id", userId)
    .limit(500);

  return (data ?? []).map((row) => row.follower_id);
}
