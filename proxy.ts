import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthCallback, isAuthPage, safeNextPath } from "@/lib/auth-routes";
import {
  readIsAdmin,
  readMaintenanceState,
} from "@/lib/maintenance-state";
import type { Database } from "@/types/database";

function redirectWithCookies(url: URL, response: NextResponse) {
  const redirectResponse = NextResponse.redirect(url);

  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });

  return redirectResponse;
}

/**
 * Refreshes the Supabase auth session on every request and guards private routes.
 * Without env variables the app keeps working as a static UI prototype.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Verify the JWT locally when the project uses asymmetric signing keys.
  // This avoids an auth round trip on every navigation.
  let signedIn = false;
  let userId: string | null = null;

  try {
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims?.sub);
    userId = data?.claims?.sub ?? null;
  } catch {
    // Treat an unavailable auth server as a signed-out visitor.
    signedIn = false;
    userId = null;
  }

  const { pathname, search } = request.nextUrl;
  const isPublicAuthRoute = isAuthPage(pathname) || isAuthCallback(pathname);
  const isApiRoute = pathname.startsWith("/api/");
  const isMaintenanceRoute = pathname === "/maintenance";

  // Supabase may fall back to the Site URL when a redirect URL is not allowed.
  // Forward auth parameters to the dedicated handlers instead of dropping them.
  if (!signedIn && pathname === "/") {
    const hasCode = request.nextUrl.searchParams.has("code");
    const hasTokenHash = request.nextUrl.searchParams.has("token_hash");

    if (hasCode || hasTokenHash) {
      const callbackUrl = request.nextUrl.clone();
      callbackUrl.pathname = hasTokenHash ? "/auth/confirm" : "/auth/callback";
      return redirectWithCookies(callbackUrl, response);
    }
  }

  // Maintenance mode overrides the usual auth guard: the screen is public,
  // the auth pages stay reachable so an admin can sign in and unlock the site.
  const maintenance = await readMaintenanceState(supabase);

  if (maintenance.active) {
    const isAdmin = signedIn && userId ? await readIsAdmin(supabase, userId) : false;

    if (!isAdmin) {
      if (isApiRoute) {
        return NextResponse.json(
          { error: "maintenance", message: "Сейчас идут технические работы." },
          { status: 503 },
        );
      }

      if (!isMaintenanceRoute && !isPublicAuthRoute) {
        return redirectWithCookies(
          new URL("/maintenance", request.url),
          response,
        );
      }
    }
  }

  if (!signedIn && !isPublicAuthRoute && !isApiRoute && !isMaintenanceRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";

    const next = `${pathname}${search}`;
    if (next !== "/") {
      loginUrl.searchParams.set("next", next);
    }

    return redirectWithCookies(loginUrl, response);
  }

  // Signed-in users normally skip the auth pages, but adding another account
  // explicitly opens them with ?add=1 — keep that route available.
  const addingAccount = request.nextUrl.searchParams.get("add") === "1";

  if (signedIn && isAuthPage(pathname) && !addingAccount) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return redirectWithCookies(new URL(next, request.url), response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|wav|ogg|m4a)$).*)",
  ],
};
