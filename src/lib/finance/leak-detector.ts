import { formatCurrency, roundMoney } from "@/lib/format";
import {
  calculateCoreSummary,
  filterConfirmedTransactions,
  TransactionRecord,
} from "@/lib/finance/calculator";

export interface DetectedLeak {
  alertType: string;
  title: string;
  description: string;
  metricName: string;
  previousValue: number;
  currentValue: number;
  percentageChange: number;
  comparisonPeriod: string;
  whyItMatters: string;
  suggestedNextStep: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  fingerprint: string;
}

export interface LeakDetectionReport {
  hasSufficientData: boolean;
  insufficientDataReason: string | null;
  analyzedTransactionCount: number;
  leaks: DetectedLeak[];
}

function getWindowTransactions(
  txs: TransactionRecord[],
  start: Date,
  end: Date
): TransactionRecord[] {
  return txs.filter((t) => {
    const dt = new Date(t.transactionDate);
    return dt >= start && dt <= end;
  });
}

function sumCategory(txs: TransactionRecord[], type: "INCOME" | "EXPENSE", category: string): number {
  return roundMoney(
    txs
      .filter((t) => t.transactionType === type && t.category === category)
      .reduce((acc, t) => acc + t.amount, 0)
  );
}

export function detectProfitLeaks(
  allTransactions: TransactionRecord[],
  currency: string = "INR",
  now: Date = new Date()
): LeakDetectionReport {
  const confirmed = filterConfirmedTransactions(allTransactions);

  if (confirmed.length < 4) {
    return {
      hasSufficientData: false,
      insufficientDataReason:
        "More transaction records are needed to detect reliable trends. Record at least 4 confirmed transactions across multiple days or periods.",
      analyzedTransactionCount: confirmed.length,
      leaks: [],
    };
  }

  const endCurrent = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const startCurrent30 = new Date(endCurrent);
  startCurrent30.setDate(startCurrent30.getDate() - 29);
  startCurrent30.setHours(0, 0, 0, 0);

  const endPrev30 = new Date(startCurrent30.getTime() - 1);
  const startPrev30 = new Date(endPrev30);
  startPrev30.setDate(startPrev30.getDate() - 29);
  startPrev30.setHours(0, 0, 0, 0);

  const current30Txs = getWindowTransactions(confirmed, startCurrent30, endCurrent);
  const prev30Txs = getWindowTransactions(confirmed, startPrev30, endPrev30);

  const leaks: DetectedLeak[] = [];

  // 1. Category-wise sudden increase (Last 30 days vs Previous 30 days)
  if (current30Txs.length > 0 && prev30Txs.length > 0) {
    const expenseCategories = Array.from(
      new Set(
        [...current30Txs, ...prev30Txs]
          .filter((t) => t.transactionType === "EXPENSE")
          .map((t) => t.category)
      )
    );

    for (const category of expenseCategories) {
      const prevVal = sumCategory(prev30Txs, "EXPENSE", category);
      const currVal = sumCategory(current30Txs, "EXPENSE", category);
      if (prevVal > 0 && currVal > prevVal) {
        const pct = roundMoney(((currVal - prevVal) / prevVal) * 100);
        const absDiff = roundMoney(currVal - prevVal);
        if (pct >= 15 && absDiff >= 200) {
          const severity = pct >= 40 ? "HIGH" : pct >= 25 ? "MEDIUM" : "LOW";
          leaks.push({
            alertType: "EXPENSE_SPIKE",
            title: `${category} expenses rose ${pct}%`,
            description: `Your ${category.toLowerCase()} expenses increased by ${pct}% (${formatCurrency(
              prevVal,
              currency
            )} to ${formatCurrency(currVal, currency)}) compared with the previous 30-day period.`,
            metricName: `${category} Expense`,
            previousValue: prevVal,
            currentValue: currVal,
            percentageChange: pct,
            comparisonPeriod: "Last 30 days vs previous 30 days",
            whyItMatters: `Unchecked growth in ${category.toLowerCase()} directly reduces your store's operating margin.`,
            suggestedNextStep: `Review individual ${category.toLowerCase()} bills from the last 30 days to verify whether rates increased or usage jumped.`,
            severity,
            fingerprint: `spike-30d-${category.toLowerCase().replace(/\s+/g, "-")}`,
          });
        }
      }
    }

    // 2. Declining sales check
    const currSummary = calculateCoreSummary(current30Txs);
    const prevSummary = calculateCoreSummary(prev30Txs);

    if (prevSummary.totalRevenue > 0 && currSummary.totalRevenue < prevSummary.totalRevenue) {
      const dropPct = roundMoney(
        ((currSummary.totalRevenue - prevSummary.totalRevenue) / prevSummary.totalRevenue) * 100
      );
      if (Math.abs(dropPct) >= 12) {
        leaks.push({
          alertType: "DECLINING_SALES",
          title: `Sales decreased by ${Math.abs(dropPct)}%`,
          description: `Confirmed revenue dropped from ${formatCurrency(
            prevSummary.totalRevenue,
            currency
          )} to ${formatCurrency(currSummary.totalRevenue, currency)} (${dropPct}%).`,
          metricName: "Total Revenue",
          previousValue: prevSummary.totalRevenue,
          currentValue: currSummary.totalRevenue,
          percentageChange: dropPct,
          comparisonPeriod: "Last 30 days vs previous 30 days",
          whyItMatters: "Lower revenue with fixed overheads like rent and wages rapidly compresses profit.",
          suggestedNextStep: "Check which days or products slowed down and verify whether all daily sales were recorded.",
          severity: Math.abs(dropPct) >= 25 ? "HIGH" : "MEDIUM",
          fingerprint: "declining-sales-30d",
        });
      }
    }

    // 3. Profit margin compression check
    if (prevSummary.totalRevenue > 0 && currSummary.totalRevenue > 0) {
      const marginDiff = roundMoney(currSummary.profitMargin - prevSummary.profitMargin);
      if (marginDiff <= -4) {
        leaks.push({
          alertType: "MARGIN_DROP",
          title: `Profit margin fell by ${Math.abs(marginDiff).toFixed(1)} percentage points`,
          description: `Estimated profit margin moved from ${prevSummary.profitMargin.toFixed(
            1
          )}% to ${currSummary.profitMargin.toFixed(1)}% across the two periods.`,
          metricName: "Profit Margin (%)",
          previousValue: prevSummary.profitMargin,
          currentValue: currSummary.profitMargin,
          percentageChange: marginDiff,
          comparisonPeriod: "Last 30 days vs previous 30 days",
          whyItMatters: "Even when sales look steady, shrinking margins leave less cash after expenses.",
          suggestedNextStep: "Compare supplier pricing and top expense categories using the What-If Simulator.",
          severity: marginDiff <= -10 ? "HIGH" : "MEDIUM",
          fingerprint: "margin-compression-30d",
        });
      }
    }
  }

  // 4. Consecutive 3-period rising expense check (last 3 calendar/rolling 14-day or monthly buckets)
  const monthBuckets = new Map<string, Map<string, number>>();
  for (const t of confirmed) {
    if (t.transactionType !== "EXPENSE") continue;
    const dt = new Date(t.transactionDate);
    const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const catMap = monthBuckets.get(mKey) ?? new Map<string, number>();
    catMap.set(t.category, roundMoney((catMap.get(t.category) ?? 0) + t.amount));
    monthBuckets.set(mKey, catMap);
  }
  const sortedMonths = Array.from(monthBuckets.keys()).sort();
  if (sortedMonths.length >= 3) {
    const lastThree = sortedMonths.slice(-3);
    const allCats = new Set<string>();
    for (const m of lastThree) {
      monthBuckets.get(m)?.forEach((_, cat) => allCats.add(cat));
    }
    for (const cat of allCats) {
      const v1 = monthBuckets.get(lastThree[0])?.get(cat) ?? 0;
      const v2 = monthBuckets.get(lastThree[1])?.get(cat) ?? 0;
      const v3 = monthBuckets.get(lastThree[2])?.get(cat) ?? 0;
      if (v1 > 0 && v2 > v1 && v3 > v2) {
        const pct = roundMoney(((v3 - v1) / v1) * 100);
        if (pct >= 10) {
          leaks.push({
            alertType: "RECURRING_CREEP",
            title: `${cat} rose for 3 consecutive months`,
            description: `Your ${cat.toLowerCase()} expenses increased consistently over the last three recorded months (${lastThree[0]}: ${formatCurrency(
              v1,
              currency
            )}, ${lastThree[1]}: ${formatCurrency(v2, currency)}, ${lastThree[2]}: ${formatCurrency(
              v3,
              currency
            )}).`,
            metricName: `${cat} Monthly Trend`,
            previousValue: v1,
            currentValue: v3,
            percentageChange: pct,
            comparisonPeriod: `${lastThree[0]} to ${lastThree[2]}`,
            whyItMatters: "Steady multi-month creep often goes unnoticed until it becomes a major fixed cost.",
            suggestedNextStep: `Negotiate rates or audit recurring ${cat.toLowerCase()} invoices before next month.`,
            severity: pct >= 30 ? "HIGH" : "MEDIUM",
            fingerprint: `creep-3m-${cat.toLowerCase().replace(/\s+/g, "-")}-${lastThree[2]}`,
          });
        }
      }
    }
  }

  // 5. Unusual single expense outlier (> 2.2x category average with >= 3 records)
  const expensesByCat = new Map<string, TransactionRecord[]>();
  for (const t of confirmed) {
    if (t.transactionType !== "EXPENSE") continue;
    const list = expensesByCat.get(t.category) ?? [];
    list.push(t);
    expensesByCat.set(t.category, list);
  }

  for (const [cat, list] of expensesByCat.entries()) {
    if (list.length < 4) continue;
    const sortedByDate = [...list].sort(
      (a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime()
    );
    const latest = sortedByDate[0];
    const prior = sortedByDate.slice(1);
    const priorAvg = roundMoney(prior.reduce((a, b) => a + b.amount, 0) / prior.length);
    if (priorAvg > 0 && latest.amount > priorAvg * 2.2 && latest.amount - priorAvg >= 500) {
      const pct = roundMoney(((latest.amount - priorAvg) / priorAvg) * 100);
      leaks.push({
        alertType: "UNUSUAL_TRANSACTION",
        title: `Unusual ${cat} payment detected`,
        description: `A ${cat.toLowerCase()} entry of ${formatCurrency(
          latest.amount,
          currency
        )} ("${latest.description}") is ${pct}% above your typical average of ${formatCurrency(
          priorAvg,
          currency
        )}.`,
        metricName: `${cat} Single Entry`,
        previousValue: priorAvg,
        currentValue: latest.amount,
        percentageChange: pct,
        comparisonPeriod: `Latest entry vs ${prior.length} prior entries`,
        whyItMatters: "Large one-off expenses can signal duplicate billing, emergency repairs, or entry typos.",
        suggestedNextStep: "Verify the receipt and confirm whether the amount was entered accurately.",
        severity: pct >= 200 ? "HIGH" : "MEDIUM",
        fingerprint: `outlier-${latest.id}`,
      });
    }
  }

  // 6. Category consuming a large proportion of revenue (> 35%)
  const overall = calculateCoreSummary(confirmed);
  if (overall.totalRevenue > 0) {
    for (const [cat, list] of expensesByCat.entries()) {
      const catSum = roundMoney(list.reduce((a, b) => a + b.amount, 0));
      const sharePct = roundMoney((catSum / overall.totalRevenue) * 100);
      const threshold = cat === "Purchases" || cat === "Supplier payments" ? 65 : 35;
      if (sharePct >= threshold && catSum >= 500) {
        leaks.push({
          alertType: "HIGH_REVENUE_SHARE",
          title: `${cat} consumes ${sharePct}% of total revenue`,
          description: `${cat} totals ${formatCurrency(
            catSum,
            currency
          )}, which represents ${sharePct}% of your confirmed revenue (${formatCurrency(
            overall.totalRevenue,
            currency
          )}).`,
          metricName: `${cat} / Revenue Share`,
          previousValue: threshold,
          currentValue: sharePct,
          percentageChange: roundMoney(sharePct - threshold),
          comparisonPeriod: "All recorded confirmed transactions",
          whyItMatters: "When one cost category absorbs too much revenue, the business has little buffer for slow weeks.",
          suggestedNextStep: `Evaluate vendor alternatives or pricing adjustments to bring ${cat.toLowerCase()} below ${threshold}% of revenue.`,
          severity: sharePct >= threshold + 15 ? "HIGH" : "MEDIUM",
          fingerprint: `share-${cat.toLowerCase().replace(/\s+/g, "-")}`,
        });
      }
    }
  }

  const hasPreviousComparison = current30Txs.length > 0 && prev30Txs.length > 0;
  const hasMonthlySeries = sortedMonths.length >= 2;

  return {
    hasSufficientData: hasPreviousComparison || hasMonthlySeries || leaks.length > 0,
    insufficientDataReason:
      !hasPreviousComparison && !hasMonthlySeries && leaks.length === 0
        ? "All your recorded transactions fall in a single short window. Add transactions across at least two periods (e.g., last month and this month) for period-over-period leak detection."
        : null,
    analyzedTransactionCount: confirmed.length,
    leaks: leaks.sort((a, b) => {
      const rank = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      return rank[b.severity] - rank[a.severity];
    }),
  };
}
