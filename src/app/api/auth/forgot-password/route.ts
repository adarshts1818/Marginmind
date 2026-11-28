import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const clientId = getClientIdentifier(req);
  const limit = checkRateLimit(`forgot:${clientId}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many reset requests. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true },
    });

    let devResetUrl: string | undefined;

    if (user) {
      const token = crypto.randomBytes(24).toString("hex");
      const expires = new Date(Date.now() + 60 * 60 * 1000);
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetToken: token,
          resetTokenExpires: expires,
        },
      });

      if (process.env.NODE_ENV !== "production") {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        devResetUrl = `${baseUrl}/reset-password?token=${token}`;
      }
    }

    return NextResponse.json({
      message:
        "If an account exists for that email address, a password reset link has been generated.",
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process password reset request." },
      { status: 500 }
    );
  }
}
