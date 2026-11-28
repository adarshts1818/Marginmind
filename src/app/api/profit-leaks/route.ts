import { NextResponse } from "next/server";
import { requireAuth, requireBusinessAccess } from "@/lib/auth";
import { detectProfitLeaks } from "@/lib/finance/leak-detector";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const access = await requireBusinessAccess(user.id, businessId);
  if (access.error || !access.business) return access.error!;

  const transactions = await prisma.transaction.findMany({
    where: { businessId: access.business.id },
    orderBy: { transactionDate: "asc" },
  });

  const report = detectProfitLeaks(transactions, access.business.currency);

  // Sync detected leaks into FinancialAlert preserving REVIEWED / DISMISSED states
  const savedAlerts = [];
  for (const leak of report.leaks) {
    const upserted = await prisma.financialAlert.upsert({
      where: {
        businessId_fingerprint: {
          businessId: access.business.id,
          fingerprint: leak.fingerprint,
        },
      },
      create: {
        businessId: access.business.id,
        alertType: leak.alertType,
        title: leak.title,
        description: leak.description,
        metricName: leak.metricName,
        previousValue: leak.previousValue,
        currentValue: leak.currentValue,
        percentageChange: leak.percentageChange,
        comparisonPeriod: leak.comparisonPeriod,
        whyItMatters: leak.whyItMatters,
        suggestedNextStep: leak.suggestedNextStep,
        aiExplanation:
          "Heuristic interpretation: Review supplier bills, seasonal footfall, or utility usage during this period before taking action.",
        severity: leak.severity,
        status: "ACTIVE",
        fingerprint: leak.fingerprint,
      },
      update: {
        title: leak.title,
        description: leak.description,
        previousValue: leak.previousValue,
        currentValue: leak.currentValue,
        percentageChange: leak.percentageChange,
        comparisonPeriod: leak.comparisonPeriod,
        severity: leak.severity,
      },
    });
    savedAlerts.push(upserted);
  }

  const allAlerts = await prisma.financialAlert.findMany({
    where: { businessId: access.business.id },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    hasSufficientData: report.hasSufficientData,
    insufficientDataReason: report.insufficientDataReason,
    analyzedTransactionCount: report.analyzedTransactionCount,
    alerts: allAlerts,
  });
}
