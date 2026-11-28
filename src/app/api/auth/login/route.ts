import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const clientId = getClientIdentifier(req);
  const limit = checkRateLimit(`login:${clientId}`, 20, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login input" },
        { status: 400 }
      );
    }

    const { email, password, rememberMe } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        businesses: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            storeName: true,
            ownerName: true,
            category: true,
            currency: true,
            preferredLanguage: true,
          },
        },
      },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await signSessionToken(
      {
        userId: user.id,
        email: user.email,
        tokenVersion: user.tokenVersion,
        rememberMe,
      },
      rememberMe
    );

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        emailVerified: user.emailVerified,
        hasCompletedWelcome: user.hasCompletedWelcome,
        activeBusinessId: user.activeBusinessId ?? user.businesses[0]?.id ?? null,
      },
      businesses: user.businesses,
    });
    attachSessionCookie(res, token, rememberMe);
    return res;
  } catch (err) {
    console.error("Login error:", err);
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    const message = err instanceof Error ? err.message : "";

    if (
      code === "P2021" ||
      code === "P1001" ||
      message.includes("PrismaClientInitializationError") ||
      message.includes("does not exist") ||
      message.includes("Can't reach database")
    ) {
      return NextResponse.json(
        {
          error:
            "Database is not connected or initialized yet. Verify DATABASE_URL and database schema setup.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
