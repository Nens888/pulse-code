import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type SessionUser = {
  id: string;
  email: string | null;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  isAdmin: boolean;
};

function pickString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/**
 * Returns the signed-in user together with the public profile fields.
 * Deduplicated per request, so a page and its shell can call it safely.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;

  if (!claims?.sub) {
    return null;
  }

  const metadata = claims.user_metadata ?? {};
  const email = claims.email ?? null;
  const fallbackUsername = email?.split("@")[0] ?? "user";

  let profile: {
    username: string | null;
    display_name: string | null;
    bio: string | null;
    avatar_url: string | null;
    cover_url: string | null;
    is_admin: boolean | null;
  } | null = null;

  try {
    const { data } = await supabase
      .from("profiles")
      .select("username, display_name, bio, avatar_url, cover_url, is_admin")
      .eq("id", claims.sub)
      .maybeSingle();

    profile = data;
  } catch {
    // The app still works before the SQL migration is applied.
  }

  const username =
    pickString(profile?.username) ??
    pickString(metadata.username) ??
    fallbackUsername;

  const displayName =
    pickString(profile?.display_name) ??
    pickString(metadata.display_name) ??
    username;

  return {
    id: claims.sub,
    email,
    username,
    displayName,
    bio: pickString(profile?.bio) ?? pickString(metadata.bio),
    avatarUrl: pickString(profile?.avatar_url) ?? pickString(metadata.avatar_url),
    coverUrl: pickString(profile?.cover_url) ?? pickString(metadata.cover_url),
    isAdmin: Boolean(profile?.is_admin),
  };
});
