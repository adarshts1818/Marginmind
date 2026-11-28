import { NextResponse } from "next/server";
import { requireAuth, requireBusinessAccess } from "@/lib/auth";
import {
  buildAnalyticsBundle,
  DatePreset,
  resolveDateRange,
} from "@/lib/finance/calculator";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const access = await requireBusinessAccess(user.id, businessId);
  if (access.error || !access.business) return access.error!;

  const preset = (url.searchParams.get("preset") as DatePreset | null) || "last30";
  const startDate = url.searchParams.get("startDate");
  const endDate = url.searchParams.get("endDate");
  const range = resolveDateRange(preset, startDate, endDate);

  const transactions = await prisma.transaction.findMany({
    where: { businessId: access.business.id },
    orderBy: { transactionDate: "asc" },
  });

  const analytics = buildAnalyticsBundle(transactions, range);
  const todayBundle = buildAnalyticsBundle(transactions, resolveDateRange("today"));

  return NextResponse.json({
    business: {
      id: access.business.id,
      storeName: access.business.storeName,
      ownerName: access.business.ownerName,
      currency: access.business.currency,
      preferredLanguage: access.business.preferredLanguage,
    },
    rangeLabel: range.label,
    analytics,
    todaySummary: todayBundle.summary,
  });
}
