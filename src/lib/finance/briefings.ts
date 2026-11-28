import { formatCurrency, roundMoney } from "@/lib/format";
import {
  buildAnalyticsBundle,
  resolveDateRange,
  TransactionRecord,
} from "@/lib/finance/calculator";
import { detectProfitLeaks } from "@/lib/finance/leak-detector";

export interface BriefingOutput {
  period: "DAILY" | "WEEKLY";
  periodLabel: string;
  hasSufficientData: boolean;
  summaryText: string;
  metrics: {
    revenue: number;
    expenses: number;
    estimatedProfit: number;
    profitMargin: number;
    transactionCount: number;
    topExpenseCategory: string | null;
    topExpenseAmount: number;
    previousWeekRevenue?: number;
    previousWeekProfit?: number;
    alertCount: number;
  };
}

export function generateDeterministicBriefing(
  storeName: string,
  allTransactions: TransactionRecord[],
  period: "DAILY" | "WEEKLY",
  currency: string = "INR",
  language: string = "en-IN",
  now: Date = new Date()
): BriefingOutput {
  const leakReport = detectProfitLeaks(allTransactions, currency, now);

  if (period === "DAILY") {
    const todayRange = resolveDateRange("today", null, null, now);
    const bundle = buildAnalyticsBundle(allTransactions, todayRange);
    const s = bundle.summary;
    const topExp = bundle.expenseByCategory[0] ?? null;

    if (s.transactionCount === 0) {
      return {
        period: "DAILY",
        periodLabel: now.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        hasSufficientData: false,
        summaryText: `No confirmed transactions have been recorded for ${storeName} today yet. Record a sale or expense by voice or manual entry to generate today's financial summary.`,
        metrics: {
          revenue: 0,
          expenses: 0,
          estimatedProfit: 0,
          profitMargin: 0,
          transactionCount: 0,
          topExpenseCategory: null,
          topExpenseAmount: 0,
          alertCount: leakReport.leaks.length,
        },
      };
    }

    const profitLabel =
      s.estimatedNetProfit >= 0
        ? `an estimated net profit of ${formatCurrency(s.estimatedNetProfit, currency)}`
        : `an estimated net loss of ${formatCurrency(Math.abs(s.estimatedNetProfit), currency)}`;

    const lines = [
      `Daily Briefing for ${storeName} (${todayRange.label}):`,
      `Today you recorded ${s.transactionCount} confirmed transaction${
        s.transactionCount === 1 ? "" : "s"
      }. Total sales were ${formatCurrency(
        s.totalRevenue,
        currency
      )} and total expenses were ${formatCurrency(s.totalExpenses, currency)}, leaving ${profitLabel} (${s.profitMargin.toFixed(
        1
      )}% margin).`,
    ];

    if (topExp) {
      lines.push(
        `Highest expense category today: ${topExp.category} at ${formatCurrency(
          topExp.amount,
          currency
        )}.`
      );
    }

    if (leakReport.leaks.length > 0) {
      lines.push(
        `Active Profit Alert: ${leakReport.leaks[0].title}. ${leakReport.leaks[0].suggestedNextStep}`
      );
    }

    return {
      period: "DAILY",
      periodLabel: now.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      hasSufficientData: true,
      summaryText: lines.join(" "),
      metrics: {
        revenue: s.totalRevenue,
        expenses: s.totalExpenses,
        estimatedProfit: s.estimatedNetProfit,
        profitMargin: s.profitMargin,
        transactionCount: s.transactionCount,
        topExpenseCategory: topExp?.category ?? null,
        topExpenseAmount: topExp?.amount ?? 0,
        alertCount: leakReport.leaks.length,
      },
    };
  }

  // WEEKLY BRIEFING
  const thisWeekRange = resolveDateRange("last7", null, null, now);
  const thisWeek = buildAnalyticsBundle(allTransactions, thisWeekRange);

  const prevEnd = new Date(thisWeekRange.start!.getTime() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - 6);
  prevStart.setHours(0, 0, 0, 0);
  const prevWeek = buildAnalyticsBundle(allTransactions, {
    start: prevStart,
    end: prevEnd,
    label: "Previous 7 days",
  });

  const s = thisWeek.summary;
  const topExp = thisWeek.expenseByCategory[0] ?? null;

  if (s.transactionCount === 0) {
    return {
      period: "WEEKLY",
      periodLabel: "Last 7 days",
      hasSufficientData: false,
      summaryText: `${storeName} has no confirmed transactions in the last 7 days. Add daily sales and expenses so MarginMind can compute weekly trends and comparisons.`,
      metrics: {
        revenue: 0,
        expenses: 0,
        estimatedProfit: 0,
        profitMargin: 0,
        transactionCount: 0,
        topExpenseCategory: null,
        topExpenseAmount: 0,
        previousWeekRevenue: prevWeek.summary.totalRevenue,
        previousWeekProfit: prevWeek.summary.estimatedNetProfit,
        alertCount: leakReport.leaks.length,
      },
    };
  }

  const lines = [
    `Weekly Briefing for ${storeName} (Last 7 days):`,
    `Total revenue reached ${formatCurrency(
      s.totalRevenue,
      currency
    )} across ${s.incomeCount} income entries, while expenses totaled ${formatCurrency(
      s.totalExpenses,
      currency
    )}. Estimated net profit is ${formatCurrency(
      s.estimatedNetProfit,
      currency
    )} (${s.profitMargin.toFixed(1)}% margin).`,
  ];

  if (prevWeek.summary.transactionCount > 0 && prevWeek.summary.totalRevenue > 0) {
    const revDelta = roundMoney(
      ((s.totalRevenue - prevWeek.summary.totalRevenue) / prevWeek.summary.totalRevenue) * 100
    );
    lines.push(
      `Compared with the previous 7 days (${formatCurrency(
        prevWeek.summary.totalRevenue,
        currency
      )}), revenue ${revDelta >= 0 ? "grew" : "declined"} by ${Math.abs(revDelta).toFixed(1)}%.`
    );
  } else {
    lines.push("Not enough prior-week data is available yet for a week-over-week comparison.");
  }

  if (topExp) {
    lines.push(
      `Largest expense category this week was ${topExp.category} (${formatCurrency(
        topExp.amount,
        currency
      )}).`
    );
  }

  if (leakReport.leaks.length > 0) {
    lines.push(
      `Potential profit leak flagged: ${leakReport.leaks[0].description} Suggested action: ${leakReport.leaks[0].suggestedNextStep}`
    );
  }

  void language;
  return {
    period: "WEEKLY",
    periodLabel: "Last 7 days",
    hasSufficientData: true,
    summaryText: lines.join(" "),
    metrics: {
      revenue: s.totalRevenue,
      expenses: s.totalExpenses,
      estimatedProfit: s.estimatedNetProfit,
      profitMargin: s.profitMargin,
      transactionCount: s.transactionCount,
      topExpenseCategory: topExp?.category ?? null,
      topExpenseAmount: topExp?.amount ?? 0,
      previousWeekRevenue: prevWeek.summary.totalRevenue,
      previousWeekProfit: prevWeek.summary.estimatedNetProfit,
      alertCount: leakReport.leaks.length,
    },
  };
}
