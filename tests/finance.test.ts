import { describe, expect, it } from "vitest";
import {
  buildAnalyticsBundle,
  calculateCoreSummary,
  TransactionRecord,
} from "@/lib/finance/calculator";
import { detectProfitLeaks } from "@/lib/finance/leak-detector";
import { runWhatIfSimulation } from "@/lib/finance/simulator";
import { buildCsv } from "@/lib/csv";

const now = new Date("2026-11-28T10:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000);

describe("Deterministic Financial Calculation Engine", () => {
  it("computes revenue, expenses, estimated profit, margin, and cash flow accurately", () => {
    const txs: TransactionRecord[] = [
      {
        id: "1",
        amount: 5000,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Cash sales",
        transactionDate: daysAgo(1),
        paymentMethod: "CASH",
        source: "VOICE",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "2",
        amount: 3000,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Credit udhaar sale",
        transactionDate: daysAgo(1),
        paymentMethod: "CREDIT",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "3",
        amount: 2000,
        transactionType: "EXPENSE",
        category: "Purchases",
        description: "Stock purchase",
        transactionDate: daysAgo(1),
        paymentMethod: "UPI",
        source: "VOICE",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "4",
        amount: 99999,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Unconfirmed pending entry should NOT be counted",
        transactionDate: daysAgo(1),
        paymentMethod: "CASH",
        source: "VOICE",
        confirmationStatus: "PENDING",
      },
    ];

    const summary = calculateCoreSummary(txs);
    expect(summary.totalRevenue).toBe(8000);
    expect(summary.totalExpenses).toBe(2000);
    expect(summary.estimatedNetProfit).toBe(6000);
    expect(summary.profitMargin).toBe(75);
    expect(summary.transactionCount).toBe(3);
    expect(summary.pendingCount).toBe(1);
    expect(summary.cashInflow).toBe(5000);
    expect(summary.creditSalesAmount).toBe(3000);
    expect(summary.netCashFlow).toBe(3000);
  });

  it("handles zero revenue without division-by-zero", () => {
    const txs: TransactionRecord[] = [
      {
        id: "e1",
        amount: 1200,
        transactionType: "EXPENSE",
        category: "Rent",
        description: "Shop rent",
        transactionDate: daysAgo(2),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
    ];
    const summary = calculateCoreSummary(txs);
    expect(summary.totalRevenue).toBe(0);
    expect(summary.estimatedNetProfit).toBe(-1200);
    expect(summary.profitMargin).toBe(0);
  });

  it("detects electricity spike and 3-month transport creep accurately", () => {
    const txs: TransactionRecord[] = [
      {
        id: "s1",
        amount: 20000,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Sales",
        transactionDate: daysAgo(10),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "s2",
        amount: 20000,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Sales prev",
        transactionDate: daysAgo(40),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "eb-prev",
        amount: 1000,
        transactionType: "EXPENSE",
        category: "Electricity",
        description: "Prev EB",
        transactionDate: daysAgo(40),
        paymentMethod: "UPI",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "eb-curr",
        amount: 1220,
        transactionType: "EXPENSE",
        category: "Electricity",
        description: "Curr EB",
        transactionDate: daysAgo(5),
        paymentMethod: "UPI",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "tr1",
        amount: 1000,
        transactionType: "EXPENSE",
        category: "Transportation",
        description: "Sept transport",
        transactionDate: new Date("2026-09-15T10:00:00Z"),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "tr2",
        amount: 1300,
        transactionType: "EXPENSE",
        category: "Transportation",
        description: "Oct transport",
        transactionDate: new Date("2026-10-15T10:00:00Z"),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "tr3",
        amount: 1600,
        transactionType: "EXPENSE",
        category: "Transportation",
        description: "Nov transport",
        transactionDate: new Date("2026-11-15T10:00:00Z"),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
    ];

    const report = detectProfitLeaks(txs, "INR", now);
    expect(report.hasSufficientData).toBe(true);
    const ebAlert = report.leaks.find((l) => l.metricName === "Electricity Expense");
    expect(ebAlert).toBeDefined();
    expect(ebAlert?.percentageChange).toBe(22);

    const trAlert = report.leaks.find((l) => l.alertType === "RECURRING_CREEP");
    expect(trAlert).toBeDefined();
    expect(trAlert?.percentageChange).toBe(60);
  });

  it("explains insufficient data honestly when fewer than 4 records exist", () => {
    const report = detectProfitLeaks([], "INR", now);
    expect(report.hasSufficientData).toBe(false);
    expect(report.leaks.length).toBe(0);
    expect(report.insufficientDataReason).toContain("More transaction records");
  });
});

describe("What-If Financial Simulator", () => {
  it("calculates price increase and supplier cost reduction without mutating input", () => {
    const txs: TransactionRecord[] = [
      {
        id: "1",
        amount: 50000,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Monthly sales",
        transactionDate: daysAgo(5),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "2",
        amount: 20000,
        transactionType: "EXPENSE",
        category: "Supplier payments",
        description: "Supplier",
        transactionDate: daysAgo(5),
        paymentMethod: "UPI",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        id: "3",
        amount: 10000,
        transactionType: "EXPENSE",
        category: "Rent",
        description: "Rent",
        transactionDate: daysAgo(5),
        paymentMethod: "BANK_TRANSFER",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
    ];

    const sim = runWhatIfSimulation(
      txs,
      {
        scenarioName: "Price +10%, Supplier -15%",
        priceChangePct: 10,
        salesVolumeChangePct: 0,
        supplierCostChangePct: -15,
        transportCostChangePct: 0,
        discountPct: 0,
        monthlyRentDelta: 0,
        monthlyStaffDelta: 0,
        otherExpenseDelta: 0,
        periodDays: 30,
      },
      "INR",
      now
    );

    expect(sim.baseline.revenue).toBe(50000);
    expect(sim.baseline.expenses).toBe(30000);
    expect(sim.baseline.profit).toBe(20000);
    expect(sim.proposed.revenue).toBe(55000);
    expect(sim.proposed.expenses).toBe(27000);
    expect(sim.proposed.profit).toBe(28000);
    expect(sim.delta.profitDiff).toBe(8000);

    // Ensure baseline records were untouched
    expect(buildAnalyticsBundle(txs).summary.totalRevenue).toBe(50000);
  });

  it("sanitizes CSV formula injection cells", () => {
    const csv = buildCsv(["Desc", "Amount"], [["=CMD|'/C calc'!A0", "100"]]);
    expect(csv).toContain("\"'=CMD|'/C calc'!A0\"");
  });
});
