"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BarChart3, Info, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell, useAppContext } from "@/components/AppShell";
import { Badge, Card, Input } from "@/components/ui";
import { formatCurrency } from "@/lib/format";

type DatePreset = "today" | "yesterday" | "last7" | "last30" | "thisMonth" | "all" | "custom";

interface AnalyticsResponse {
  rangeLabel: string;
  analytics: {
    summary: {
      totalRevenue: number;
      totalExpenses: number;
      estimatedNetProfit: number;
      profitMargin: number;
      transactionCount: number;
      cashInflow: number;
      cashOutflow: number;
      netCashFlow: number;
      creditSalesAmount: number;
      creditExpensesAmount: number;
      pendingCount: number;
      estimateNote: string;
    };
    dailySeries: Array<{ label: string; revenue: number; expenses: number; profit: number; margin: number }>;
    weeklySeries: Array<{ label: string; revenue: number; expenses: number; profit: number; margin: number }>;
    monthlySeries: Array<{ label: string; revenue: number; expenses: number; profit: number; margin: number }>;
    expenseByCategory: Array<{ category: string; amount: number; percentageOfExpenses: number; percentageOfRevenue: number; count: number }>;
    incomeByCategory: Array<{ category: string; amount: number; percentageOfRevenue: number; count: number }>;
  };
}

function AnalyticsContent() {
  const { activeBusiness } = useAppContext();
  const [preset, setPreset] = useState<DatePreset>("last30");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [granularity, setGranularity] = useState<"daily" | "weekly" | "monthly">("daily");
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        businessId: activeBusiness.id,
        preset,
        ...(preset === "custom" && customStart ? { startDate: customStart } : {}),
        ...(preset === "custom" && customEnd ? { endDate: customEnd } : {}),
      });
      const res = await fetch(`/api/analytics?${params}`, { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, preset, customStart, customEnd]);

  useEffect(() => {
    load();
  }, [load]);

  const currency = activeBusiness?.currency ?? "INR";
  const s = data?.analytics.summary;
  const activeSeries =
    granularity === "daily"
      ? data?.analytics.dailySeries
      : granularity === "weekly"
      ? data?.analytics.weeklySeries
      : data?.analytics.monthlySeries;

  const PRESETS: { key: DatePreset; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "yesterday", label: "Yesterday" },
    { key: "last7", label: "Last 7 days" },
    { key: "last30", label: "Last 30 days" },
    { key: "thisMonth", label: "This month" },
    { key: "all", label: "All time" },
    { key: "custom", label: "Custom" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
          <BarChart3 className="h-4 w-4" />
          Financial Analytics
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
          Profit, Cash Flow &amp; Trend Analysis
        </h1>
        <p className="mt-1 text-sm text-[#54625A]">
          Deterministic calculations directly from {activeBusiness?.storeName}&rsquo;s confirmed transactions.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPreset(p.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                preset === p.key
                  ? "bg-[#143D2B] text-white"
                  : "border border-[#E4DFD5] bg-white text-[#35423B] hover:bg-[#E7EFEA]/60"
              }`}
            >
              {p.label}
            </button>
          ))}
          {preset === "custom" && (
            <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 sm:ml-2">
              <Input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="h-9 w-36" />
              <span className="text-xs text-[#54625A]">to</span>
              <Input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="h-9 w-36" />
            </div>
          )}
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D5E4DB] border-t-[#143D2B]" />
        </div>
      ) : !s || s.transactionCount === 0 ? (
        <Card className="p-8 text-center text-sm text-[#54625A]">
          No confirmed transactions exist for <strong>{data?.rangeLabel ?? "this range"}</strong>. Add sales or expenses to view profit analytics.
        </Card>
      ) : (
        <>
          {/* Cash Flow vs Estimated Net Profit */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-5 border-[#C9DBCF] bg-[#E7EFEA]/35">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#143D2B]">
                  Estimated Operating Summary ({data?.rangeLabel})
                </span>
                <Badge tone="sage">{s.transactionCount} confirmed</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#54625A]">Confirmed Revenue</p>
                  <p className="font-mono-num text-xl font-bold text-[#1D6F42]">
                    {formatCurrency(s.totalRevenue, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#54625A]">Confirmed Expenses</p>
                  <p className="font-mono-num text-xl font-bold text-[#9B2C2C]">
                    {formatCurrency(s.totalExpenses, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#54625A]">Estimated Net Profit</p>
                  <p className="font-mono-num text-xl font-bold text-[#143D2B]">
                    {formatCurrency(s.estimatedNetProfit, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#54625A]">Profit Margin</p>
                  <p className="font-mono-num text-xl font-bold text-[#9A5E1F]">
                    {s.profitMargin.toFixed(1)}%
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#C4833D]">
                  Cash Flow vs Credit / Udhaar
                </span>
                <Badge tone="copper">Liquidity</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#54625A]">Cash/UPI/Bank Inflow</p>
                  <p className="font-mono-num text-lg font-bold text-[#1D6F42]">
                    {formatCurrency(s.cashInflow, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#54625A]">Cash/UPI/Bank Outflow</p>
                  <p className="font-mono-num text-lg font-bold text-[#9B2C2C]">
                    {formatCurrency(s.cashOutflow, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#54625A]">Net Cash Flow</p>
                  <p className="font-mono-num text-lg font-bold text-[#143D2B]">
                    {formatCurrency(s.netCashFlow, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#54625A]">Credit / Udhaar Sales</p>
                  <p className="font-mono-num text-lg font-bold text-[#9A5E1F]">
                    {formatCurrency(s.creditSalesAmount, currency)}
                  </p>
                </div>
              </div>
            </Card>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-[#E4DFD5] bg-white px-4 py-3 text-xs text-[#46534C]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#143D2B]" />
            <span>{s.estimateNote}</span>
          </div>

          {/* Granularity Switch + Income vs Expenses + Profit Bar Chart */}
          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-[#143D2B]">
                Profit &amp; Loss Breakdown ({granularity})
              </h2>
              <div className="flex gap-1.5 rounded-xl bg-[#FAF7F2] p-1 border border-[#E4DFD5]">
                {(["daily", "weekly", "monthly"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGranularity(g)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                      granularity === g ? "bg-[#143D2B] text-white" : "text-[#54625A]"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={activeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#54625A" }} />
                <YAxis tick={{ fontSize: 11, fill: "#54625A" }} tickFormatter={(v) => formatCurrency(v, currency, { compact: true })} />
                <Tooltip
                  formatter={(v: number, name: string) => [formatCurrency(v, currency), name]}
                  contentStyle={{ borderRadius: "12px", border: "1px solid #E4DFD5", fontSize: 12 }}
                />
                <Bar dataKey="revenue" name="Revenue" fill="#143D2B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#C4833D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" name="Est. Profit" fill="#6B9E82" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Profit Margin Trend */}
          <Card className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#C4833D]" />
              <h2 className="font-semibold text-[#143D2B]">Profit Margin Trend (%)</h2>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={activeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#54625A" }} />
                <YAxis tick={{ fontSize: 11, fill: "#54625A" }} unit="%" />
                <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`, "Profit Margin"]} />
                <Line type="monotone" dataKey="margin" stroke="#143D2B" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Category-wise Expense & Income Tables */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-3 font-semibold text-[#143D2B]">Expense Breakdown by Category</h2>
              {data.analytics.expenseByCategory.length === 0 ? (
                <p className="text-sm text-[#54625A]">No expenses in this period.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.analytics.expenseByCategory.map((cat) => (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#1C2420]">
                          {cat.category} ({cat.count})
                        </span>
                        <span className="font-mono-num font-semibold text-[#9B2C2C]">
                          {formatCurrency(cat.amount, currency)} ({cat.percentageOfExpenses.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#FAF7F2]">
                        <div
                          className="h-2 rounded-full bg-[#C4833D]"
                          style={{ width: `${Math.min(100, cat.percentageOfExpenses)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="mb-3 font-semibold text-[#143D2B]">Income Breakdown by Category</h2>
              {data.analytics.incomeByCategory.length === 0 ? (
                <p className="text-sm text-[#54625A]">No income recorded in this period.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.analytics.incomeByCategory.map((cat) => (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#1C2420]">
                          {cat.category} ({cat.count})
                        </span>
                        <span className="font-mono-num font-semibold text-[#1D6F42]">
                          {formatCurrency(cat.amount, currency)} ({cat.percentageOfRevenue.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#FAF7F2]">
                        <div
                          className="h-2 rounded-full bg-[#143D2B]"
                          style={{ width: `${Math.min(100, cat.percentageOfRevenue)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AnalyticsContent />
    </AppShell>
  );
}
