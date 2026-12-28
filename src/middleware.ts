import { NextRequest, NextResponse } from "next/server";

function normalizeHost(hostHeader: string | null): string {
  return (hostHeader || "").toLowerCase().trim().replace(/:\d+$/, "");
}

function addSecurityHeaders(res: NextResponse, isAdmin: boolean): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", isAdmin ? "no-referrer" : "strict-origin-when-cross-origin");
  res.headers.set("X-Frame-Options", isAdmin ? "DENY" : "SAMEORIGIN");
  if (isAdmin) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.headers.set("Pragma", "no-cache");
  }
  return res;
}

const ADMIN_SUBPATHS = new Map<string, string>([
  ["/", "/admin"],
  ["/login", "/admin/login"],
  ["/unauthorized", "/admin/unauthorized"],
  ["/forgot-password", "/admin/forgot-password"],
  ["/reset-password", "/admin/reset-password"],
]);

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const rawHost = (req.headers.get("host") || "").toLowerCase().trim();
  const host = normalizeHost(rawHost);

  const configuredAdminHost = normalizeHost(process.env.ADMIN_HOST || null);
  const enforceSubdomain =
    process.env.ENFORCE_ADMIN_SUBDOMAIN === "true" || Boolean(configuredAdminHost);

  const isAdminSubdomain =
    (configuredAdminHost && host === configuredAdminHost) ||
    host.startsWith("manage.");

  // Allow Next internals & static assets untouched
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/uploads") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // Dedicated Admin Subdomain: manage.CLIENTDOMAIN.com
  if (isAdminSubdomain) {
    if (pathname.startsWith("/api/admin") || pathname.startsWith("/api/health")) {
      return addSecurityHeaders(NextResponse.next(), true);
    }

    // Rewrite clean subdomain routes to internal /admin/* App Router pages
    const mapped = ADMIN_SUBPATHS.get(pathname);
    if (mapped) {
      const url = req.nextUrl.clone();
      url.pathname = mapped;
      return addSecurityHeaders(NextResponse.rewrite(url), true);
    }

    if (pathname.startsWith("/admin")) {
      return addSecurityHeaders(NextResponse.next(), true);
    }

    // Block public storefront routes on the admin subdomain
    if (pathname.startsWith("/api/")) {
      return addSecurityHeaders(
        NextResponse.json({ error: "Not found" }, { status: 404 }),
        true
      );
    }
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = "/";
    return addSecurityHeaders(NextResponse.redirect(redirectUrl), true);
  }

  // Public Host: block direct /admin* page access when subdomain isolation is enforced
  if (pathname.startsWith("/admin")) {
    if (enforceSubdomain) {
      const notFoundUrl = req.nextUrl.clone();
      notFoundUrl.pathname = "/_not-found";
      return addSecurityHeaders(
        NextResponse.rewrite(notFoundUrl, { status: 404 }),
        true
      );
    }
    return addSecurityHeaders(NextResponse.next(), true);
  }

  if (pathname.startsWith("/api/admin")) {
    return addSecurityHeaders(NextResponse.next(), true);
  }

  return addSecurityHeaders(NextResponse.next(), false);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
