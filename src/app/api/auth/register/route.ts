import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  hashPassword,
  signSessionToken,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const clientId = getClientIdentifier(req);
  const limit = checkRateLimit(`register:${clientId}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const { name, email, mobile, password } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const verificationToken = crypto.randomBytes(24).toString("hex");

    const user = await prisma.user.create({
      data: {
        name,
        email,
        mobile: mobile || null,
        passwordHash,
        verificationToken,
        emailVerified: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        emailVerified: true,
        tokenVersion: true,
        hasCompletedWelcome: true,
        activeBusinessId: true,
      },
    });

    const token = await signSessionToken(
      {
        userId: user.id,
        email: user.email,
        tokenVersion: user.tokenVersion,
      },
      false
    );

    const res = NextResponse.json(
      {
        user,
        message: "Account created successfully. Complete your store profile to begin.",
      },
      { status: 201 }
    );
    attachSessionCookie(res, token, false);
    return res;
  } catch (err) {
    console.error("Registration error:", err);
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
      { error: "Unable to complete registration right now." },
      { status: 500 }
    );
  }
}
