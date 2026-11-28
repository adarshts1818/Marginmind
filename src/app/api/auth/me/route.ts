import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const businesses = await prisma.business.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
  });

  const activeBusiness =
    businesses.find((b) => b.id === user.activeBusinessId) ?? businesses[0] ?? null;

  return NextResponse.json({
    user,
    businesses,
    activeBusiness,
  });
}
