import { NextResponse, type NextRequest } from "next/server";
import { isJwtExpired, parseJwtPayload } from "@/lib/jwt";

const AUTH_REQUIRED_PREFIXES = [
  "/customers/home",
  "/customers/my-tickets",
  "/customers/transactions",
  "/customers/profile",
  "/profile",
  "/transaction",
  "/organizer",
  "/admin",
  "/staff",
];

const STAFF_RESTRICTED_PREFIXES = [
  "/customers",
  "/profile",
  "/transaction",
  "/organizer",
];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function redirectToRestricted(
  request: NextRequest,
  reason: string,
  clearToken = false,
): NextResponse {
  const url = new URL("/restricted", request.url);
  url.searchParams.set("reason", reason);
  const response = NextResponse.redirect(url);
  if (clearToken) {
    response.cookies.delete("token");
  }
  return response;
}

async function resolveVerifiedRole(
  apiUrl: string,
  token: string,
  fallbackRole?: string,
): Promise<{ unauthorized: boolean; role?: string }> {
  try {
    const response = await fetch(`${apiUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403) {
      return { unauthorized: true };
    }

    if (!response.ok) {
      return { unauthorized: false, role: fallbackRole };
    }

    const json = await response.json().catch(() => null);
    return {
      unauthorized: false,
      role: json?.data?.role ?? fallbackRole,
    };
  } catch {
    return { unauthorized: false, role: fallbackRole };
  }
}

async function verifyApprovedOrganizer(
  apiUrl: string,
  token: string,
): Promise<"approved" | "unauthorized" | "forbidden"> {
  try {
    const response = await fetch(`${apiUrl}/organizer/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403) {
      return "unauthorized";
    }

    if (!response.ok) {
      return "forbidden";
    }

    const profile = await response.json().catch(() => null);
    return profile?.status === "APPROVED" ? "approved" : "forbidden";
  } catch {
    return "forbidden";
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const requiresAuth = AUTH_REQUIRED_PREFIXES.some((prefix) =>
    matchesPrefix(pathname, prefix),
  );
  const isStaffRestrictedPath = STAFF_RESTRICTED_PREFIXES.some((prefix) =>
    matchesPrefix(pathname, prefix),
  );

  const token = request.cookies.get("token")?.value;
  const payload = token ? parseJwtPayload(token) : null;
  const hasValidToken = Boolean(token && payload && !isJwtExpired(payload));

  if (!requiresAuth && !isStaffRestrictedPath) {
    return NextResponse.next();
  }

  if (!requiresAuth) {
    // Public routes like /customers/events remain open to guests,
    // but signed-in STAFF accounts cannot access customer pages.
    if (hasValidToken && token && payload) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const session = await resolveVerifiedRole(apiUrl, token, payload.role);
      if (session.unauthorized) {
        return redirectToRestricted(request, "unauthenticated", true);
      }
      if (session.role === "STAFF") {
        return redirectToRestricted(request, "customer");
      }
    }
    return NextResponse.next();
  }

  if (!hasValidToken || !token || !payload) {
    return redirectToRestricted(request, "unauthenticated", Boolean(token));
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  // Resolve live role from backend DB once so mid-session promotions/demotions
  // take effect immediately without forcing logout/login.
  const session = await resolveVerifiedRole(apiUrl, token, payload.role);
  if (session.unauthorized) {
    return redirectToRestricted(request, "unauthenticated", true);
  }

  const liveRole = session.role;

  // Admin routes require live ADMIN role
  if (matchesPrefix(pathname, "/admin") && liveRole !== "ADMIN") {
    return redirectToRestricted(request, "admin");
  }

  // Staff routes require live STAFF or ADMIN role
  if (
    matchesPrefix(pathname, "/staff") &&
    liveRole !== "STAFF" &&
    liveRole !== "ADMIN"
  ) {
    return redirectToRestricted(request, "staff");
  }

  // Staff accounts cannot access customer / profile / transaction / organizer pages
  if (isStaffRestrictedPath && liveRole === "STAFF") {
    return redirectToRestricted(request, "customer");
  }

  // Organizer management subroutes (/organizer/*) require an approved organizer profile.
  // Exact /organizer remains accessible to non-staff logged-in users to apply or view status.
  if (pathname.startsWith("/organizer/")) {
    const status = await verifyApprovedOrganizer(apiUrl, token);
    if (status === "unauthorized") {
      return redirectToRestricted(request, "unauthenticated", true);
    }
    if (status !== "approved") {
      return redirectToRestricted(request, "organizer");
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
