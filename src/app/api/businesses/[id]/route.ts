import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { businessSchema } from "@/lib/validation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const { id } = await context.params;
  const business = await prisma.business.findFirst({
    where: { id, ownerId: user.id },
  });

  if (!business) {
    return NextResponse.json(
      { error: "Business not found or access denied." },
      { status: 404 }
    );
  }

  return NextResponse.json({ business });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const { id } = await context.params;
  const existing = await prisma.business.findFirst({
    where: { id, ownerId: user.id },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Business not found or access denied." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = businessSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid business update" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const openingDate =
      d.openingDate !== undefined
        ? d.openingDate && !Number.isNaN(Date.parse(d.openingDate))
          ? new Date(d.openingDate)
          : null
        : undefined;

    const updated = await prisma.business.update({
      where: { id: existing.id },
      data: {
        ...(d.storeName !== undefined ? { storeName: d.storeName } : {}),
        ...(d.ownerName !== undefined ? { ownerName: d.ownerName } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.location !== undefined ? { location: d.location } : {}),
        ...(d.currency !== undefined ? { currency: d.currency } : {}),
        ...(d.preferredLanguage !== undefined
          ? { preferredLanguage: d.preferredLanguage }
          : {}),
        ...(d.financialYearStart !== undefined
          ? { financialYearStart: d.financialYearStart }
          : {}),
        ...(openingDate !== undefined ? { openingDate } : {}),
        ...(d.briefingTime !== undefined ? { briefingTime: d.briefingTime } : {}),
        ...(d.notificationsEnabled !== undefined
          ? { notificationsEnabled: d.notificationsEnabled }
          : {}),
        ...(d.voiceAutoSpeak !== undefined
          ? { voiceAutoSpeak: d.voiceAutoSpeak }
          : {}),
      },
    });

    return NextResponse.json({ business: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update business profile." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const { id } = await context.params;
  const existing = await prisma.business.findFirst({
    where: { id, ownerId: user.id },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Business not found or access denied." },
      { status: 404 }
    );
  }

  await prisma.business.delete({ where: { id: existing.id } });

  const remaining = await prisma.business.findFirst({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { activeBusinessId: remaining?.id ?? null },
  });

  return NextResponse.json({
    message: "Business and its financial records have been deleted.",
    nextActiveBusinessId: remaining?.id ?? null,
  });
}
