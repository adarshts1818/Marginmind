import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { businessSchema } from "@/lib/validation";

export async function GET() {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const businesses = await prisma.business.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    businesses,
    activeBusinessId: user.activeBusinessId ?? businesses[0]?.id ?? null,
  });
}

export async function POST(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = businessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid business profile details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const openingDate =
      data.openingDate && !Number.isNaN(Date.parse(data.openingDate))
        ? new Date(data.openingDate)
        : null;

    const business = await prisma.business.create({
      data: {
        ownerId: user.id,
        storeName: data.storeName,
        ownerName: data.ownerName,
        category: data.category,
        description: data.description || null,
        location: data.location,
        currency: data.currency,
        preferredLanguage: data.preferredLanguage,
        financialYearStart: data.financialYearStart,
        openingDate,
        briefingTime: data.briefingTime ?? "20:00",
        notificationsEnabled: data.notificationsEnabled ?? true,
        voiceAutoSpeak: data.voiceAutoSpeak ?? true,
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { activeBusinessId: business.id },
    });

    return NextResponse.json({ business }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create business profile." },
      { status: 500 }
    );
  }
}
