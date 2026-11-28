import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  SessionPayload,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session-token";

export {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
};
export type { SessionPayload };

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  rememberMe: boolean = false
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      emailVerified: true,
      tokenVersion: true,
      hasCompletedWelcome: true,
      activeBusinessId: true,
      createdAt: true,
    },
  });

  if (!user || user.tokenVersion !== payload.tokenVersion) {
    return null;
  }

  return user;
}

export async function requireAuth() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 }
      ),
    };
  }
  return { user, error: null };
}

/**
 * Enforces strict business-level data isolation.
 * Only returns the business if its ownerId matches the authenticated user's id.
 */
export async function requireBusinessAccess(userId: string, requestedBusinessId?: string | null) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { activeBusinessId: true },
  });

  const targetId = requestedBusinessId || user?.activeBusinessId;

  if (targetId) {
    const business = await prisma.business.findFirst({
      where: {
        id: targetId,
        ownerId: userId,
      },
    });
    if (!business) {
      return {
        business: null,
        error: NextResponse.json(
          { error: "Business not found or access denied." },
          { status: 403 }
        ),
      };
    }
    return { business, error: null };
  }

  const firstBusiness = await prisma.business.findFirst({
    where: { ownerId: userId },
    orderBy: { createdAt: "asc" },
  });

  if (!firstBusiness) {
    return {
      business: null,
      error: NextResponse.json(
        { error: "No business profile found. Please complete store setup first." },
        { status: 404 }
      ),
    };
  }

  return { business: firstBusiness, error: null };
}
