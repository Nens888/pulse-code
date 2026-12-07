const AUTH_PAGES = new Set(["/login", "/register"]);

export function isAuthPage(pathname: string) {
  return AUTH_PAGES.has(pathname);
}

export function isAuthCallback(pathname: string) {
  return pathname === "/auth/callback" || pathname === "/auth/confirm";
}

/**
 * Only allow internal absolute paths as a post-login destination.
 * Prevents open redirects via `?next=https://example.com`.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/") {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  return value;
}
