"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { AppShell, useAppContext } from "@/components/AppShell";
import { Badge, Button, Card, Input, Select } from "@/components/ui";
import { formatCurrency, formatDate } from "@/lib/format";

type DatePreset = "today" | "last7" | "last30" | "thisMonth" | "all" | "custom";

interface ReportPayload {
  analytics: {
    summary: {
      totalRevenue: number;
      totalExpenses: number;
      estimatedNetProfit: number;
      profitMargin: number;
      transactionCount: number;
      estimateNote: string;
    };
    weeklySeries: Array<{ label: string; revenue: number; expenses: number; profit: number; margin: number }>;
    monthlySeries: Array<{ label: string; revenue: number; expenses: number; profit: number; margin: number }>;
    expenseByCategory: Array<{ category: string; amount: number; percentageOfExpenses: number; count: number }>;
    incomeByCategory: Array<{ category: string; amount: number; percentageOfRevenue: number; count: number }>;
  };
  rangeLabel: string;
}

interface TxRow {
  id: string;
  transactionDate: string;
  transactionType: string;
  category: string;
  description: string;
  amount: number;
  paymentMethod: string;
  source: string;
}

function ReportsContent() {
  const { activeBusiness } = useAppContext();
  const [tab, setTab] = useState<"pnl" | "sales" | "expenses" | "categories" | "comparison" | "history">("pnl");
  const [preset, setPreset] = useState<DatePreset>("last30");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [txs, setTxs] = useState<TxRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const q = new URLSearchParams({
        businessId: activeBusiness.id,
        preset,
        ...(preset === "custom" && startDate ? { startDate } : {}),
        ...(preset === "custom" && endDate ? { endDate } : {}),
      });
      const txQ = new URLSearchParams(q);
      if (typeFilter !== "ALL") txQ.set("type", typeFilter);
      if (search) txQ.set("search", search);

      const [aRes, tRes] = await Promise.all([
        fetch(`/api/analytics?${q}`, { cache: "no-store" }),
        fetch(`/api/transactions?${txQ}&limit=500`, { cache: "no-store" }),
      ]);
      if (aRes.ok) setReport(await aRes.json());
      if (tRes.ok) {
        const d = await tRes.json();
        setTxs(d.transactions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, preset, startDate, endDate, typeFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const currency = activeBusiness?.currency ?? "INR";
  const s = report?.analytics.summary;

  const exportCsv = () => {
    if (!activeBusiness) return;
    const params = new URLSearchParams({
      businessId: activeBusiness.id,
      preset,
      ...(preset === "custom" && startDate ? { startDate } : {}),
      ...(preset === "custom" && endDate ? { endDate } : {}),
      ...(typeFilter !== "ALL" ? { type: typeFilter } : {}),
    });
    window.open(`/api/transactions/export?${params}`, "_blank");
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
            <FileSpreadsheet className="h-4 w-4" />
            Financial Reports
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
            {activeBusiness?.storeName} – Statements &amp; Exports
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Report
          </Button>
        </div>
      </div>

      {/* Filters & Report Tabs */}
      <Card className="no-print p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["today", "last7", "last30", "thisMonth", "all", "custom"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                preset === p ? "bg-[#143D2B] text-white" : "border border-[#E4DFD5] bg-white text-[#35423B]"
              }`}
            >
              {p === "all" ? "All time" : p === "last7" ? "Last 7 days" : p === "last30" ? "Last 30 days" : p === "thisMonth" ? "This month" : p}
            </button>
          ))}
          {preset === "custom" && (
            <div className="flex gap-2">
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 w-36" />
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 w-36" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-[#EFEAE0] pt-3">
          {[
            { id: "pnl", label: "Profit & Loss Summary" },
            { id: "sales", label: "Sales Report" },
            { id: "expenses", label: "Expense Report" },
            { id: "categories", label: "Category-Wise Report" },
            { id: "comparison", label: "Weekly & Monthly Comparison" },
            { id: "history", label: "Transaction History" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === t.id ? "bg-[#E7EFEA] text-[#143D2B]" : "text-[#54625A] hover:bg-[#FAF7F2]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#D5E4DB] border-t-[#143D2B]" />
        </div>
      ) : (
        <Card className="print-card p-6">
          <div className="mb-4 border-b border-[#EFEAE0] pb-3 flex justify-between items-center">
            <div>
              <h2 className="font-display text-xl font-bold text-[#143D2B]">
                {activeBusiness?.storeName} — {tab.toUpperCase()} Report
              </h2>
              <p className="text-xs text-[#54625A]">Period: {report?.rangeLabel}</p>
            </div>
            <Badge tone="sage">{s?.transactionCount ?? 0} confirmed entries</Badge>
          </div>

          {tab === "pnl" && s && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-[#FAF7F2] p-4 border border-[#E4DFD5]">
                  <p className="text-xs text-[#54625A]">Total Revenue</p>
                  <p className="font-mono-num text-xl font-bold text-[#1D6F42]">{formatCurrency(s.totalRevenue, currency)}</p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] p-4 border border-[#E4DFD5]">
                  <p className="text-xs text-[#54625A]">Total Expenses</p>
                  <p className="font-mono-num text-xl font-bold text-[#9B2C2C]">{formatCurrency(s.totalExpenses, currency)}</p>
                </div>
                <div className="rounded-xl bg-[#E7EFEA] p-4 border border-[#C9DBCF]">
                  <p className="text-xs text-[#143D2B]">Estimated Net Profit</p>
                  <p className="font-mono-num text-xl font-bold text-[#143D2B]">{formatCurrency(s.estimatedNetProfit, currency)}</p>
                </div>
                <div className="rounded-xl bg-[#FAF7F2] p-4 border border-[#E4DFD5]">
                  <p className="text-xs text-[#54625A]">Profit Margin</p>
                  <p className="font-mono-num text-xl font-bold text-[#9A5E1F]">{s.profitMargin.toFixed(1)}%</p>
                </div>
              </div>
              <p className="text-xs text-[#54625A]">{s.estimateNote}</p>
            </div>
          )}

          {(tab === "sales" || tab === "expenses" || tab === "history") && (
            <div className="space-y-3">
              {tab === "history" && (
                <div className="no-print flex flex-wrap gap-2 pb-2">
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search description or category..."
                    className="w-64"
                  />
                  <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-36">
                    <option value="ALL">All Types</option>
                    <option value="INCOME">Sales / Income</option>
                    <option value="EXPENSE">Expenses</option>
                  </Select>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#EFEAE0] text-left text-xs uppercase text-[#54625A]">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3">Description</th>
                      <th className="py-2 pr-3">Method</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0]">
                    {txs
                      .filter((t) =>
                        tab === "sales"
                          ? t.transactionType === "INCOME"
                          : tab === "expenses"
                          ? t.transactionType === "EXPENSE"
                          : true
                      )
                      .map((t) => (
                        <tr key={t.id}>
                          <td className="py-2 pr-3 text-xs text-[#54625A]">{formatDate(t.transactionDate)}</td>
                          <td className="py-2 pr-3 text-xs font-medium">{t.category}</td>
                          <td className="py-2 pr-3">{t.description}</td>
                          <td className="py-2 pr-3 text-xs text-[#54625A]">{t.paymentMethod}</td>
                          <td className={`py-2 text-right font-mono-num font-semibold ${t.transactionType === "INCOME" ? "text-[#1D6F42]" : "text-[#9B2C2C]"}`}>
                            {t.transactionType === "INCOME" ? "+" : "−"}
                            {formatCurrency(t.amount, currency)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "categories" && report && (
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-2 font-semibold text-[#143D2B]">Income Categories</h3>
                {report.analytics.incomeByCategory.map((c) => (
                  <div key={c.category} className="flex justify-between border-b border-[#EFEAE0] py-2 text-sm">
                    <span>{c.category} ({c.count})</span>
                    <span className="font-mono-num font-bold text-[#1D6F42]">{formatCurrency(c.amount, currency)}</span>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="mb-2 font-semibold text-[#143D2B]">Expense Categories</h3>
                {report.analytics.expenseByCategory.map((c) => (
                  <div key={c.category} className="flex justify-between border-b border-[#EFEAE0] py-2 text-sm">
                    <span>{c.category} ({c.count})</span>
                    <span className="font-mono-num font-bold text-[#9B2C2C]">{formatCurrency(c.amount, currency)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "comparison" && report && (
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-2 font-semibold text-[#143D2B]">Weekly Comparison</h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EFEAE0] text-left text-[#54625A]">
                      <th className="py-2">Week</th>
                      <th className="py-2">Revenue</th>
                      <th className="py-2">Expenses</th>
                      <th className="py-2">Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0]">
                    {report.analytics.weeklySeries.map((w) => (
                      <tr key={w.label}>
                        <td className="py-2 font-medium">{w.label}</td>
                        <td className="py-2 font-mono-num text-[#1D6F42]">{formatCurrency(w.revenue, currency)}</td>
                        <td className="py-2 font-mono-num text-[#9B2C2C]">{formatCurrency(w.expenses, currency)}</td>
                        <td className="py-2 font-mono-num font-bold">{formatCurrency(w.profit, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <h3 className="mb-2 font-semibold text-[#143D2B]">Monthly Comparison</h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EFEAE0] text-left text-[#54625A]">
                      <th className="py-2">Month</th>
                      <th className="py-2">Revenue</th>
                      <th className="py-2">Expenses</th>
                      <th className="py-2">Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0]">
                    {report.analytics.monthlySeries.map((m) => (
                      <tr key={m.label}>
                        <td className="py-2 font-medium">{m.label}</td>
                        <td className="py-2 font-mono-num text-[#1D6F42]">{formatCurrency(m.revenue, currency)}</td>
                        <td className="py-2 font-mono-num text-[#9B2C2C]">{formatCurrency(m.expenses, currency)}</td>
                        <td className="py-2 font-mono-num font-bold">{formatCurrency(m.profit, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export default function ReportsPage() {
  return (
    <AppShell>
      <ReportsContent />
    </AppShell>
  );
}
