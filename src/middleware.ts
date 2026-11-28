import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session-token";

const PROTECTED_PREFIXES = [
  "/welcome",
  "/setup",
  "/dashboard",
  "/voice-assistant",
  "/voice-ledger",
  "/transactions",
  "/analytics",
  "/profit-leaks",
  "/simulator",
  "/advisor",
  "/briefings",
  "/reports",
  "/business-profile",
  "/settings",
];

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAuthPage = AUTH_PAGES.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`)
  );

  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/welcome", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/welcome/:path*",
    "/setup/:path*",
    "/dashboard/:path*",
    "/voice-assistant/:path*",
    "/voice-ledger/:path*",
    "/transactions/:path*",
    "/analytics/:path*",
    "/profit-leaks/:path*",
    "/simulator/:path*",
    "/advisor/:path*",
    "/briefings/:path*",
    "/reports/:path*",
    "/business-profile/:path*",
    "/settings/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
