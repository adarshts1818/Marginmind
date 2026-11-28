import { roundMoney } from "@/lib/format";

export interface TransactionRecord {
  id: string;
  amount: number;
  transactionType: string; // "INCOME" | "EXPENSE"
  category: string;
  description: string;
  transactionDate: Date;
  paymentMethod: string;
  source: string;
  confirmationStatus: string;
}

export type DatePreset =
  | "today"
  | "yesterday"
  | "last7"
  | "last30"
  | "thisMonth"
  | "all"
  | "custom";

export interface DateRange {
  start: Date | null;
  end: Date | null;
  label: string;
}

export function resolveDateRange(
  preset: DatePreset = "last30",
  customStart?: string | null,
  customEnd?: string | null,
  now = new Date()
): DateRange {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  switch (preset) {
    case "today":
      return { start: startOfToday, end: endOfToday, label: "Today" };
    case "yesterday": {
      const yStart = new Date(startOfToday);
      yStart.setDate(yStart.getDate() - 1);
      const yEnd = new Date(endOfToday);
      yEnd.setDate(yEnd.getDate() - 1);
      return { start: yStart, end: yEnd, label: "Yesterday" };
    }
    case "last7": {
      const start = new Date(startOfToday);
      start.setDate(start.getDate() - 6);
      return { start, end: endOfToday, label: "Last 7 days" };
    }
    case "last30": {
      const start = new Date(startOfToday);
      start.setDate(start.getDate() - 29);
      return { start, end: endOfToday, label: "Last 30 days" };
    }
    case "thisMonth": {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return { start, end: endOfToday, label: "This month" };
    }
    case "custom": {
      const start = customStart ? new Date(`${customStart}T00:00:00`) : null;
      const end = customEnd ? new Date(`${customEnd}T23:59:59.999`) : null;
      return {
        start: start && !Number.isNaN(start.getTime()) ? start : null,
        end: end && !Number.isNaN(end.getTime()) ? end : null,
        label:
          customStart && customEnd
            ? `${customStart} to ${customEnd}`
            : "Custom range",
      };
    }
    case "all":
    default:
      return { start: null, end: null, label: "All recorded time" };
  }
}

export interface CoreSummary {
  totalRevenue: number;
  totalExpenses: number;
  estimatedNetProfit: number;
  profitMargin: number;
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
  cashInflow: number;
  cashOutflow: number;
  netCashFlow: number;
  creditSalesAmount: number;
  creditExpensesAmount: number;
  pendingCount: number;
  estimateNote: string;
}

export interface SeriesPoint {
  key: string;
  label: string;
  revenue: number;
  expenses: number;
  profit: number;
  margin: number;
  count: number;
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percentageOfExpenses: number;
  percentageOfRevenue: number;
  count: number;
}

export interface AnalyticsBundle {
  summary: CoreSummary;
  dailySeries: SeriesPoint[];
  weeklySeries: SeriesPoint[];
  monthlySeries: SeriesPoint[];
  expenseByCategory: CategoryBreakdownItem[];
  incomeByCategory: CategoryBreakdownItem[];
}

export function filterConfirmedTransactions(
  transactions: TransactionRecord[],
  range?: DateRange
): TransactionRecord[] {
  return transactions.filter((t) => {
    if (t.confirmationStatus !== "CONFIRMED") return false;
    const dt = new Date(t.transactionDate);
    if (range?.start && dt < range.start) return false;
    if (range?.end && dt > range.end) return false;
    return true;
  });
}

export function calculateCoreSummary(
  allTransactions: TransactionRecord[],
  range?: DateRange
): CoreSummary {
  const pendingCount = allTransactions.filter((t) => {
    if (t.confirmationStatus !== "PENDING") return false;
    const dt = new Date(t.transactionDate);
    if (range?.start && dt < range.start) return false;
    if (range?.end && dt > range.end) return false;
    return true;
  }).length;

  const confirmed = filterConfirmedTransactions(allTransactions, range);

  let totalRevenue = 0;
  let totalExpenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  let cashInflow = 0;
  let cashOutflow = 0;
  let creditSalesAmount = 0;
  let creditExpensesAmount = 0;

  for (const t of confirmed) {
    const amt = roundMoney(Number(t.amount) || 0);
    if (t.transactionType === "INCOME") {
      totalRevenue += amt;
      incomeCount += 1;
      if (t.paymentMethod === "CREDIT") {
        creditSalesAmount += amt;
      } else {
        cashInflow += amt;
      }
    } else if (t.transactionType === "EXPENSE") {
      totalExpenses += amt;
      expenseCount += 1;
      if (t.paymentMethod === "CREDIT") {
        creditExpensesAmount += amt;
      } else {
        cashOutflow += amt;
      }
    }
  }

  totalRevenue = roundMoney(totalRevenue);
  totalExpenses = roundMoney(totalExpenses);
  const estimatedNetProfit = roundMoney(totalRevenue - totalExpenses);
  const profitMargin =
    totalRevenue > 0 ? roundMoney((estimatedNetProfit / totalRevenue) * 100) : 0;

  cashInflow = roundMoney(cashInflow);
  cashOutflow = roundMoney(cashOutflow);
  const netCashFlow = roundMoney(cashInflow - cashOutflow);

  return {
    totalRevenue,
    totalExpenses,
    estimatedNetProfit,
    profitMargin,
    transactionCount: confirmed.length,
    incomeCount,
    expenseCount,
    cashInflow,
    cashOutflow,
    netCashFlow,
    creditSalesAmount: roundMoney(creditSalesAmount),
    creditExpensesAmount: roundMoney(creditExpensesAmount),
    pendingCount,
    estimateNote:
      "Estimated Net Profit is calculated strictly from confirmed recorded income minus confirmed recorded expenses. It is not full GAAP/tax accounting profit unless opening/closing inventory, depreciation, and taxes are also recorded. Net Cash Flow excludes Credit/Udhaar transactions.",
  };
}

function getIsoWeekKey(date: Date): { key: string; label: string } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const key = `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;

  // Compute Monday of that week for readable label
  const monday = new Date(date);
  const diff = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - diff);
  const label = monday.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  return { key, label: `Wk ${label}` };
}

function aggregateSeries(
  transactions: TransactionRecord[],
  granularity: "day" | "week" | "month"
): SeriesPoint[] {
  const map = new Map<
    string,
    { key: string; label: string; revenue: number; expenses: number; count: number }
  >();

  const sorted = [...transactions].sort(
    (a, b) =>
      new Date(a.transactionDate).getTime() - new Date(b.transactionDate).getTime()
  );

  for (const t of sorted) {
    const dt = new Date(t.transactionDate);
    let key = "";
    let label = "";

    if (granularity === "day") {
      key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
        dt.getDate()
      ).padStart(2, "0")}`;
      label = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    } else if (granularity === "week") {
      const wk = getIsoWeekKey(dt);
      key = wk.key;
      label = wk.label;
    } else {
      key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      label = dt.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    }

    const entry = map.get(key) ?? { key, label, revenue: 0, expenses: 0, count: 0 };
    if (t.transactionType === "INCOME") {
      entry.revenue += t.amount;
    } else if (t.transactionType === "EXPENSE") {
      entry.expenses += t.amount;
    }
    entry.count += 1;
    map.set(key, entry);
  }

  return Array.from(map.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((item) => {
      const revenue = roundMoney(item.revenue);
      const expenses = roundMoney(item.expenses);
      const profit = roundMoney(revenue - expenses);
      const margin = revenue > 0 ? roundMoney((profit / revenue) * 100) : 0;
      return {
        key: item.key,
        label: item.label,
        revenue,
        expenses,
        profit,
        margin,
        count: item.count,
      };
    });
}

function aggregateByCategory(
  transactions: TransactionRecord[],
  type: "INCOME" | "EXPENSE",
  totalRevenue: number,
  totalExpenses: number
): CategoryBreakdownItem[] {
  const map = new Map<string, { amount: number; count: number }>();
  for (const t of transactions) {
    if (t.transactionType !== type) continue;
    const prev = map.get(t.category) ?? { amount: 0, count: 0 };
    prev.amount += t.amount;
    prev.count += 1;
    map.set(t.category, prev);
  }

  return Array.from(map.entries())
    .map(([category, data]) => {
      const amount = roundMoney(data.amount);
      return {
        category,
        amount,
        percentageOfExpenses:
          totalExpenses > 0 && type === "EXPENSE"
            ? roundMoney((amount / totalExpenses) * 100)
            : 0,
        percentageOfRevenue:
          totalRevenue > 0 ? roundMoney((amount / totalRevenue) * 100) : 0,
        count: data.count,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

export function buildAnalyticsBundle(
  allTransactions: TransactionRecord[],
  range?: DateRange
): AnalyticsBundle {
  const summary = calculateCoreSummary(allTransactions, range);
  const confirmed = filterConfirmedTransactions(allTransactions, range);

  return {
    summary,
    dailySeries: aggregateSeries(confirmed, "day"),
    weeklySeries: aggregateSeries(confirmed, "week"),
    monthlySeries: aggregateSeries(confirmed, "month"),
    expenseByCategory: aggregateByCategory(
      confirmed,
      "EXPENSE",
      summary.totalRevenue,
      summary.totalExpenses
    ),
    incomeByCategory: aggregateByCategory(
      confirmed,
      "INCOME",
      summary.totalRevenue,
      summary.totalExpenses
    ),
  };
}
