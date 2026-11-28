import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, requireBusinessAccess } from "@/lib/auth";
import { generateDeterministicBriefing } from "@/lib/finance/briefings";
import { prisma } from "@/lib/prisma";

const generateBriefingSchema = z.object({
  businessId: z.string().optional(),
  period: z.enum(["DAILY", "WEEKLY"]).default("DAILY"),
  language: z.string().optional(),
});

export async function GET(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const access = await requireBusinessAccess(user.id, businessId);
  if (access.error || !access.business) return access.error!;

  const briefings = await prisma.briefing.findMany({
    where: { businessId: access.business.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({
    briefings: briefings.map((b) => ({
      ...b,
      metrics: JSON.parse(b.metricsJson),
    })),
  });
}

export async function POST(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = generateBriefingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid briefing request" }, { status: 400 });
    }

    const access = await requireBusinessAccess(user.id, parsed.data.businessId);
    if (access.error || !access.business) return access.error!;

    const transactions = await prisma.transaction.findMany({
      where: { businessId: access.business.id },
      orderBy: { transactionDate: "asc" },
    });

    const targetLang = parsed.data.language || access.business.preferredLanguage;
    const output = generateDeterministicBriefing(
      access.business.storeName,
      transactions,
      parsed.data.period,
      access.business.currency,
      targetLang
    );

    const saved = await prisma.briefing.create({
      data: {
        businessId: access.business.id,
        period: output.period,
        periodLabel: output.periodLabel,
        summary: output.summaryText,
        metricsJson: JSON.stringify(output.metrics),
        language: targetLang,
      },
    });

    return NextResponse.json(
      {
        briefing: {
          ...saved,
          hasSufficientData: output.hasSufficientData,
          metrics: output.metrics,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to generate briefing." },
      { status: 500 }
    );
  }
}
