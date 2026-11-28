import { formatCurrency, roundMoney } from "@/lib/format";
import {
  calculateCoreSummary,
  filterConfirmedTransactions,
  TransactionRecord,
} from "@/lib/finance/calculator";

export interface SimulationParams {
  scenarioName: string;
  priceChangePct: number;
  salesVolumeChangePct: number;
  supplierCostChangePct: number;
  transportCostChangePct: number;
  discountPct: number;
  monthlyRentDelta: number;
  monthlyStaffDelta: number;
  otherExpenseDelta: number;
  periodDays: number;
}

export interface SimulationResult {
  scenarioName: string;
  baseline: {
    revenue: number;
    expenses: number;
    profit: number;
    margin: number;
    periodLabel: string;
    hasActualBaseline: boolean;
  };
  proposed: {
    revenue: number;
    expenses: number;
    profit: number;
    margin: number;
  };
  delta: {
    revenueDiff: number;
    revenueDiffPct: number;
    expensesDiff: number;
    expensesDiffPct: number;
    profitDiff: number;
    profitDiffPct: number;
    marginDiffPts: number;
  };
  assumptions: string[];
  disclaimer: string;
}

export function runWhatIfSimulation(
  allTransactions: TransactionRecord[],
  params: SimulationParams,
  currency: string = "INR",
  now: Date = new Date()
): SimulationResult {
  const confirmed = filterConfirmedTransactions(allTransactions);
  const startWindow = new Date(now);
  startWindow.setDate(startWindow.getDate() - (params.periodDays - 1));
  startWindow.setHours(0, 0, 0, 0);

  let windowTxs = confirmed.filter((t) => new Date(t.transactionDate) >= startWindow);
  let periodLabel = `Last ${params.periodDays} days`;

  if (windowTxs.length === 0 && confirmed.length > 0) {
    windowTxs = confirmed;
    periodLabel = "All recorded transactions";
  }

  const baseSummary = calculateCoreSummary(windowTxs);
  const hasActualBaseline = windowTxs.length > 0;

  // Break out supplier/purchase & transport baselines from confirmed window
  const supplierBase = roundMoney(
    windowTxs
      .filter(
        (t) =>
          t.transactionType === "EXPENSE" &&
          (t.category === "Purchases" || t.category === "Supplier payments")
      )
      .reduce((acc, t) => acc + t.amount, 0)
  );

  const transportBase = roundMoney(
    windowTxs
      .filter((t) => t.transactionType === "EXPENSE" && t.category === "Transportation")
      .reduce((acc, t) => acc + t.amount, 0)
  );

  const otherBaseExpenses = roundMoney(
    Math.max(0, baseSummary.totalExpenses - supplierBase - transportBase)
  );

  // Scale monthly fixed deltas to selected periodDays
  const monthScale = params.periodDays / 30;
  const scaledRentDelta = roundMoney(params.monthlyRentDelta * monthScale);
  const scaledStaffDelta = roundMoney(params.monthlyStaffDelta * monthScale);
  const scaledOtherDelta = roundMoney(params.otherExpenseDelta * monthScale);

  const priceFactor = 1 + params.priceChangePct / 100;
  const discountFactor = 1 - params.discountPct / 100;
  const volumeFactor = 1 + params.salesVolumeChangePct / 100;

  const newRevenue = roundMoney(
    Math.max(0, baseSummary.totalRevenue * priceFactor * discountFactor * volumeFactor)
  );

  // Variable purchase cost scales with volume if volume changes AND supplier price changes
  const newSupplierCost = roundMoney(
    Math.max(
      0,
      supplierBase * volumeFactor * (1 + params.supplierCostChangePct / 100)
    )
  );
  const newTransportCost = roundMoney(
    Math.max(0, transportBase * (1 + params.transportCostChangePct / 100))
  );

  const newExpenses = roundMoney(
    Math.max(
      0,
      newSupplierCost +
        newTransportCost +
        otherBaseExpenses +
        scaledRentDelta +
        scaledStaffDelta +
        scaledOtherDelta
    )
  );

  const newProfit = roundMoney(newRevenue - newExpenses);
  const newMargin = newRevenue > 0 ? roundMoney((newProfit / newRevenue) * 100) : 0;

  const revenueDiff = roundMoney(newRevenue - baseSummary.totalRevenue);
  const expensesDiff = roundMoney(newExpenses - baseSummary.totalExpenses);
  const profitDiff = roundMoney(newProfit - baseSummary.estimatedNetProfit);

  const pctDiff = (diff: number, base: number) =>
    base !== 0 ? roundMoney((diff / Math.abs(base)) * 100) : 0;

  const assumptions: string[] = [];
  if (!hasActualBaseline) {
    assumptions.push(
      "Your store has no confirmed transactions yet, so baseline figures start at ₹0."
    );
  } else {
    assumptions.push(
      `Baseline uses ${windowTxs.length} confirmed transactions from ${periodLabel}.`
    );
  }
  if (params.priceChangePct !== 0) {
    assumptions.push(`Selling prices adjusted by ${params.priceChangePct > 0 ? "+" : ""}${params.priceChangePct}%.`);
  }
  if (params.discountPct !== 0) {
    assumptions.push(`Average customer discount of ${params.discountPct}% applied to revenue.`);
  }
  if (params.salesVolumeChangePct !== 0) {
    assumptions.push(
      `Sales volume adjusted by ${params.salesVolumeChangePct > 0 ? "+" : ""}${params.salesVolumeChangePct}%, with Purchases & Supplier costs scaling proportionally.`
    );
  }
  if (params.supplierCostChangePct !== 0) {
    assumptions.push(
      `Supplier & purchase unit costs changed by ${params.supplierCostChangePct > 0 ? "+" : ""}${params.supplierCostChangePct}% (baseline: ${formatCurrency(
        supplierBase,
        currency
      )}).`
    );
  }
  if (params.transportCostChangePct !== 0) {
    assumptions.push(
      `Transportation expenses changed by ${params.transportCostChangePct > 0 ? "+" : ""}${params.transportCostChangePct}% (baseline: ${formatCurrency(
        transportBase,
        currency
      )}).`
    );
  }
  if (params.monthlyRentDelta !== 0) {
    assumptions.push(
      `Rent adjusted by ${formatCurrency(params.monthlyRentDelta, currency)}/month (${formatCurrency(
        scaledRentDelta,
        currency
      )} over ${params.periodDays} days).`
    );
  }
  if (params.monthlyStaffDelta !== 0) {
    assumptions.push(
      `Staff payroll adjusted by ${formatCurrency(params.monthlyStaffDelta, currency)}/month (${formatCurrency(
        scaledStaffDelta,
        currency
      )} over ${params.periodDays} days).`
    );
  }
  if (params.otherExpenseDelta !== 0) {
    assumptions.push(
      `Other operating expenses adjusted by ${formatCurrency(params.otherExpenseDelta, currency)}/month.`
    );
  }

  return {
    scenarioName: params.scenarioName,
    baseline: {
      revenue: baseSummary.totalRevenue,
      expenses: baseSummary.totalExpenses,
      profit: baseSummary.estimatedNetProfit,
      margin: baseSummary.profitMargin,
      periodLabel,
      hasActualBaseline,
    },
    proposed: {
      revenue: newRevenue,
      expenses: newExpenses,
      profit: newProfit,
      margin: newMargin,
    },
    delta: {
      revenueDiff,
      revenueDiffPct: pctDiff(revenueDiff, baseSummary.totalRevenue),
      expensesDiff,
      expensesDiffPct: pctDiff(expensesDiff, baseSummary.totalExpenses),
      profitDiff,
      profitDiffPct: pctDiff(profitDiff, baseSummary.estimatedNetProfit),
      marginDiffPts: roundMoney(newMargin - baseSummary.profitMargin),
    },
    assumptions,
    disclaimer:
      "Simulation results are mathematical estimates based on your selected assumptions and recorded transactions. Actual business outcomes depend on customer demand, seasonality, and unrecorded costs. Hypothetical scenarios never modify your saved ledger.",
  };
}
