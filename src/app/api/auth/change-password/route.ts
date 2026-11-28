import { NextResponse } from "next/server";
import { z } from "zod";
import {
  attachSessionCookie,
  hashPassword,
  requireAuth,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .regex(/[A-Za-z]/, "New password must include a letter")
      .regex(/\d/, "New password must include a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export async function POST(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password input" },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser || !(await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash))) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
      select: { id: true, email: true, tokenVersion: true },
    });

    const newToken = await signSessionToken({
      userId: updated.id,
      email: updated.email,
      tokenVersion: updated.tokenVersion,
    });

    const res = NextResponse.json({ message: "Password updated successfully." });
    attachSessionCookie(res, newToken, false);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to change password." },
      { status: 500 }
    );
  }
}
