import { NextResponse } from "next/server";
import { requireAuth, requireBusinessAccess } from "@/lib/auth";
import { DatePreset, resolveDateRange } from "@/lib/finance/calculator";
import { roundMoney } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const access = await requireBusinessAccess(user.id, businessId);
  if (access.error || !access.business) return access.error!;

  const type = url.searchParams.get("type");
  const category = url.searchParams.get("category");
  const source = url.searchParams.get("source");
  const status = url.searchParams.get("status");
  const search = url.searchParams.get("search")?.trim();
  const preset = (url.searchParams.get("preset") as DatePreset | null) || "all";
  const startDate = url.searchParams.get("startDate");
  const endDate = url.searchParams.get("endDate");
  const limitParam = Number(url.searchParams.get("limit") || "200");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 1000) : 200;

  const range = resolveDateRange(preset, startDate, endDate);

  const transactions = await prisma.transaction.findMany({
    where: {
      businessId: access.business.id,
      ...(type && type !== "ALL" ? { transactionType: type } : {}),
      ...(category && category !== "ALL" ? { category } : {}),
      ...(source && source !== "ALL" ? { source } : {}),
      ...(status && status !== "ALL" ? { confirmationStatus: status } : {}),
      ...(range.start || range.end
        ? {
            transactionDate: {
              ...(range.start ? { gte: range.start } : {}),
              ...(range.end ? { lte: range.end } : {}),
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { description: { contains: search } },
              { category: { contains: search } },
            ],
          }
        : {}),
    },
    orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
    take: limit,
  });

  return NextResponse.json({
    businessId: access.business.id,
    transactions,
  });
}

export async function POST(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = transactionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid transaction details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const access = await requireBusinessAccess(user.id, d.businessId);
    if (access.error || !access.business) return access.error!;

    const txDate = new Date(d.transactionDate);
    const amount = roundMoney(d.amount);

    // Prevent accidental exact duplicate voice submissions within 2 minutes
    if (d.source === "VOICE" && !body.allowDuplicate) {
      const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
      const possibleDup = await prisma.transaction.findFirst({
        where: {
          businessId: access.business.id,
          amount,
          transactionType: d.transactionType,
          category: d.category,
          createdAt: { gte: twoMinutesAgo },
        },
      });
      if (possibleDup) {
        return NextResponse.json(
          {
            error:
              "A matching voice transaction was just recorded within the last 2 minutes. Confirm again if this is a separate entry.",
            duplicateWarning: true,
          },
          { status: 409 }
        );
      }
    }

    const transaction = await prisma.transaction.create({
      data: {
        businessId: access.business.id,
        amount,
        transactionType: d.transactionType,
        category: d.category,
        description: d.description,
        transactionDate: txDate,
        paymentMethod: d.paymentMethod,
        source: d.source,
        confirmationStatus: d.confirmationStatus,
        voiceTranscript: d.voiceTranscript || null,
      },
    });

    return NextResponse.json({ transaction }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save transaction." },
      { status: 500 }
    );
  }
}
