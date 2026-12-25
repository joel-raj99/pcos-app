import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

const PUBLIC_PAGES = new Set([
  "/",
  "/login",
  "/signup",
  "/forget",
  "/reset-password",
]);

const GUEST_ONLY_PAGES = new Set(["/login", "/signup", "/forget"]);

const PUBLIC_APIS = new Set([
  "/api/auth/login",
  "/api/auth/signup",
  "/api/auth/logout",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
]);

function normalizePath(pathname: string): string {
  if (pathname === "/") return "/";
  return pathname.replace(/\/+$/, "").toLowerCase() || "/";
}

function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

function redirectToLogin(request: NextRequest, pathname: string): NextResponse {
  const loginUrl = new URL("/Login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return withSecurityHeaders(NextResponse.redirect(loginUrl));
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const normalized = normalizePath(pathname);
  const isApi = normalized.startsWith("/api/");

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? verifySessionToken(token) : null;

  // 1. Public API routes
  if (isApi && PUBLIC_APIS.has(normalized)) {
    return NextResponse.next();
  }

  // 2. Protected API routes (default-deny)
  if (isApi) {
    if (!session) {
      return withSecurityHeaders(
        NextResponse.json({ error: "Not authenticated." }, { status: 401 })
      );
    }
    if (normalized.startsWith("/api/admin") && session.role !== "admin") {
      return withSecurityHeaders(
        NextResponse.json({ error: "Admin access required." }, { status: 403 })
      );
    }
    return withSecurityHeaders(NextResponse.next());
  }

  // 3. Guest-only auth screens: bounce already signed-in users to their home
  if (GUEST_ONLY_PAGES.has(normalized)) {
    if (session) {
      const destination = session.onboardingCompleted
        ? "/Dashboard"
        : "/Personalinfo";
      return withSecurityHeaders(
        NextResponse.redirect(new URL(destination, request.url))
      );
    }
    return NextResponse.next();
  }

  // 4. Other public pages (/, /Reset-password)
  if (PUBLIC_PAGES.has(normalized)) {
    return NextResponse.next();
  }

  // 5. All remaining pages are protected by default (case-insensitive check)
  if (!session) {
    return redirectToLogin(request, pathname);
  }

  // First-time onboarding route: completed users go straight to /Dashboard
  if (
    normalized === "/personalinfo" ||
    normalized.startsWith("/personalinfo/")
  ) {
    if (session.onboardingCompleted) {
      return withSecurityHeaders(
        NextResponse.redirect(new URL("/Dashboard", request.url))
      );
    }
    return withSecurityHeaders(NextResponse.next());
  }

  // Admin-only routes
  if (normalized === "/admin" || normalized.startsWith("/admin/")) {
    if (session.role !== "admin") {
      const dashboardUrl = new URL("/Dashboard", request.url);
      dashboardUrl.searchParams.set("error", "forbidden");
      return withSecurityHeaders(NextResponse.redirect(dashboardUrl));
    }
    return withSecurityHeaders(NextResponse.next());
  }

  // Require onboarding completion before entering /Dashboard
  if (normalized === "/dashboard" || normalized.startsWith("/dashboard/")) {
    if (!session.onboardingCompleted) {
      return withSecurityHeaders(
        NextResponse.redirect(new URL("/Personalinfo", request.url))
      );
    }
    return withSecurityHeaders(NextResponse.next());
  }

  // Any future private route added under /app is authenticated & no-store by default
  return withSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    /*
     * Match every request except static assets, Next internals, and public media files.
     */
    "/((?!_next/static|_next/image|favicon\\.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2)$).*)",
  ],
};
