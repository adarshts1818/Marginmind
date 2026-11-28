import { NextResponse } from "next/server";
import { z } from "zod";
import { clearSessionCookie, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  mobile: z.string().trim().max(20).optional().nullable(),
  hasCompletedWelcome: z.boolean().optional(),
  activeBusinessId: z.string().optional(),
  verifyEmail: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile update" },
        { status: 400 }
      );
    }

    if (parsed.data.activeBusinessId) {
      const owned = await prisma.business.findFirst({
        where: { id: parsed.data.activeBusinessId, ownerId: user.id },
      });
      if (!owned) {
        return NextResponse.json(
          { error: "Cannot switch to a business you do not own." },
          { status: 403 }
        );
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.mobile !== undefined ? { mobile: parsed.data.mobile } : {}),
        ...(parsed.data.hasCompletedWelcome !== undefined
          ? { hasCompletedWelcome: parsed.data.hasCompletedWelcome }
          : {}),
        ...(parsed.data.activeBusinessId
          ? { activeBusinessId: parsed.data.activeBusinessId }
          : {}),
        ...(parsed.data.verifyEmail ? { emailVerified: true, verificationToken: null } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        emailVerified: true,
        hasCompletedWelcome: true,
        activeBusinessId: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update account profile." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    await prisma.user.delete({ where: { id: user.id } });
    const res = NextResponse.json({
      message: "Your account and all associated business records have been permanently deleted.",
    });
    clearSessionCookie(res);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to delete account." },
      { status: 500 }
    );
  }
}
