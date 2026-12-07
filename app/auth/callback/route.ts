import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth-routes";
import { createClient } from "@/lib/supabase/server";

/**
 * Handles the PKCE callback from Supabase email links and OAuth providers.
 * The `code` is exchanged for a session cookie and the user is sent onward.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  return NextResponse.redirect(
    new URL("/login?error=auth-callback", origin),
  );
}
