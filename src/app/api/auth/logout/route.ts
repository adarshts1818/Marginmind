import { NextResponse } from "next/server";
import { clearSessionCookie, getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const user = await getAuthenticatedUser();
  if (user) {
    await prisma.user
      .update({
        where: { id: user.id },
        data: { tokenVersion: { increment: 1 } },
      })
      .catch(() => null);
  }

  const res = NextResponse.json({ message: "Logged out successfully." });
  clearSessionCookie(res);
  return res;
}
