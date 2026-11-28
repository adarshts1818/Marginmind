"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Mic,
  PlusCircle,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell, useAppContext } from "@/components/AppShell";
import { Badge, Button, Card } from "@/components/ui";
import { TransactionModal } from "@/components/TransactionModal";
import { formatCurrency, formatDate, getGreeting } from "@/lib/format";

type DatePreset = "today" | "yesterday" | "last7" | "last30" | "thisMonth" | "all";

interface AnalyticsData {
  business: {
    id: string;
    storeName: string;
    ownerName: string;
    currency: string;
  };
  rangeLabel: string;
  analytics: {
    summary: {
      totalRevenue: number;
      totalExpenses: number;
      estimatedNetProfit: number;
      profitMargin: number;
      transactionCount: number;
      incomeCount: number;
      expenseCount: number;
    };
    dailySeries: Array<{ key: string; label: string; revenue: number; expenses: number; profit: number }>;
    weeklySeries: Array<{ key: string; label: string; revenue: number; expenses: number; profit: number }>;
    expenseByCategory: Array<{ category: string; amount: number; percentageOfExpenses: number }>;
  };
  todaySummary: {
    totalRevenue: number;
    totalExpenses: number;
    estimatedNetProfit: number;
    transactionCount: number;
  };
}

interface RecentTx {
  id: string;
  amount: number;
  transactionType: string;
  category: string;
  description: string;
  transactionDate: string;
  paymentMethod: string;
  confirmationStatus: string;
}

const CHART_COLORS = ["#143D2B", "#C4833D", "#6B9E82", "#E8B87A", "#4E7963", "#D4956A"];

function SummaryCard({
  label,
  value,
  change,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  change?: string;
  icon: React.ElementType;
  tone?: "default" | "income" | "expense" | "profit";
}) {
  const tones = {
    default: { bg: "bg-[#E7EFEA]", iconColor: "text-[#143D2B]" },
    income: { bg: "bg-[#E7EFEA]", iconColor: "text-[#1D6F42]" },
    expense: { bg: "bg-[#FBEAEA]", iconColor: "text-[#9B2C2C]" },
    profit: { bg: "bg-[#F7ECDF]", iconColor: "text-[#9A5E1F]" },
  };
  const t = tones[tone ?? "default"];
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#54625A]">
          {label}
        </span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${t.bg} ${t.iconColor}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
      <p className="font-mono-num mt-2 text-2xl font-bold text-[#1C2420]">{value}</p>
      {change && (
        <p className="mt-0.5 text-xs font-medium text-[#54625A]">{change}</p>
      )}
    </Card>
  );
}

function DashboardContent() {
  const { activeBusiness, user } = useAppContext();
  const [preset, setPreset] = useState<DatePreset>("last30");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [recentTxs, setRecentTxs] = useState<RecentTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [chartView, setChartView] = useState<"daily" | "weekly">("daily");

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const [analyticsRes, txRes] = await Promise.all([
        fetch(`/api/analytics?businessId=${encodeURIComponent(activeBusiness.id)}&preset=${preset}`, { cache: "no-store" }),
        fetch(`/api/transactions?businessId=${encodeURIComponent(activeBusiness.id)}&preset=${preset}&limit=8`, { cache: "no-store" }),
      ]);
      if (analyticsRes.ok) setData(await analyticsRes.json());
      if (txRes.ok) {
        const txData = await txRes.json();
        setRecentTxs(txData.transactions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, preset]);

  useEffect(() => { load(); }, [load]);

  const PRESETS: { key: DatePreset; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "yesterday", label: "Yesterday" },
    { key: "last7", label: "Last 7 days" },
    { key: "last30", label: "Last 30 days" },
    { key: "thisMonth", label: "This month" },
    { key: "all", label: "All time" },
  ];

  const greeting = getGreeting();
  const currency = activeBusiness?.currency ?? "INR";
  const s = data?.analytics.summary;
  const chartData = chartView === "daily" ? data?.analytics.dailySeries : data?.analytics.weeklySeries;
  const expenseChart = data?.analytics.expenseByCategory.slice(0, 6) ?? [];
  const hasData = (s?.transactionCount ?? 0) > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C4833D]">
            {greeting},
          </p>
          <h1 className="font-display text-2xl font-bold text-[#143D2B]">
            {activeBusiness?.ownerName ?? user?.name ?? "Owner"}!
          </h1>
          <p className="mt-0.5 text-sm text-[#54625A]">
            {activeBusiness?.storeName ?? "Your Store"} – Business Overview
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="copper" size="sm" onClick={() => setAddModalOpen(true)}>
            <PlusCircle className="h-4 w-4" />
            Add Transaction
          </Button>
          <Link href="/voice-assistant">
            <Button variant="primary" size="sm">
              <Mic className="h-4 w-4" />
              Voice Input
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Date Preset Filter */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPreset(p.key)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              preset === p.key
                ? "bg-[#143D2B] text-white shadow-sm"
                : "border border-[#E4DFD5] bg-white text-[#35423B] hover:bg-[#E7EFEA]/60"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      {!hasData && !loading ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E7EFEA]">
            <BarChart3 className="h-7 w-7 text-[#143D2B]" />
          </div>
          <h2 className="mt-3 font-display text-xl font-bold text-[#143D2B]">
            No Transactions Yet
          </h2>
          <p className="mt-1.5 text-sm text-[#54625A]">
            Start recording sales and expenses using voice or manual entry. Your financial
            dashboard will populate automatically.
          </p>
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/voice-assistant">
              <Button variant="copper">
                <Mic className="h-4 w-4" />
                Record by Voice
              </Button>
            </Link>
            <Button variant="primary" onClick={() => setAddModalOpen(true)}>
              <PlusCircle className="h-4 w-4" />
              Add Manually
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <SummaryCard
              label="Total Revenue"
              value={s ? formatCurrency(s.totalRevenue, currency) : "—"}
              change={`${s?.incomeCount ?? 0} income entries`}
              icon={TrendingUp}
              tone="income"
            />
            <SummaryCard
              label="Total Expenses"
              value={s ? formatCurrency(s.totalExpenses, currency) : "—"}
              change={`${s?.expenseCount ?? 0} expense entries`}
              icon={ArrowDownRight}
              tone="expense"
            />
            <SummaryCard
              label="Est. Net Profit"
              value={s ? formatCurrency(s.estimatedNetProfit, currency) : "—"}
              icon={ArrowUpRight}
              tone="profit"
            />
            <SummaryCard
              label="Profit Margin"
              value={s ? `${s.profitMargin.toFixed(1)}%` : "—"}
              icon={BarChart3}
            />
            <SummaryCard
              label="Transactions"
              value={String(s?.transactionCount ?? "—")}
              change={data?.rangeLabel ?? ""}
              icon={BookOpen}
            />
          </div>

          {/* Revenue vs Expenses Chart */}
          {(chartData?.length ?? 0) > 0 && (
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-semibold text-[#143D2B]">Revenue vs Expenses</h2>
                <div className="flex gap-2">
                  {(["daily", "weekly"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setChartView(v)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        chartView === v
                          ? "bg-[#143D2B] text-white"
                          : "text-[#54625A] hover:bg-[#E7EFEA]"
                      }`}
                    >
                      {v === "daily" ? "Daily" : "Weekly"}
                    </button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#143D2B" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#143D2B" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B83B3B" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#B83B3B" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#54625A" }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#54625A" }} tickLine={false} axisLine={false}
                    tickFormatter={(v) => formatCurrency(v, currency, { compact: true })} />
                  <Tooltip
                    formatter={(v: number, name: string) => [
                      formatCurrency(v, currency),
                      name === "revenue" ? "Revenue" : name === "expenses" ? "Expenses" : "Profit",
                    ]}
                    contentStyle={{ borderRadius: "12px", border: "1px solid #E4DFD5", fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#143D2B" strokeWidth={2} fill="url(#revGrad)" dot={false} />
                  <Area type="monotone" dataKey="expenses" stroke="#B83B3B" strokeWidth={2} fill="url(#expGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* Expense by Category + Quick Actions */}
          <div className="grid gap-5 lg:grid-cols-3">
            {expenseChart.length > 0 && (
              <Card className="p-5 lg:col-span-1">
                <h2 className="mb-3 font-semibold text-[#143D2B]">Expenses by Category</h2>
                <ResponsiveContainer width="100%" height={170}>
                  <PieChart>
                    <Pie data={expenseChart} dataKey="amount" nameKey="category" cx="50%" cy="50%"
                      innerRadius={45} outerRadius={75} paddingAngle={2}>
                      {expenseChart.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => [formatCurrency(v, currency)]}
                      contentStyle={{ borderRadius: "12px", border: "1px solid #E4DFD5", fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <ul className="mt-2 space-y-1.5">
                  {expenseChart.slice(0, 5).map((item, i) => (
                    <li key={item.category} className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 truncate">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="truncate text-[#35423B]">{item.category}</span>
                      </span>
                      <span className="font-mono-num shrink-0 font-semibold text-[#1C2420]">
                        {formatCurrency(item.amount, currency, { compact: true })}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {/* Quick Actions */}
            <Card className={`p-5 ${expenseChart.length > 0 ? "lg:col-span-2" : "lg:col-span-3"}`}>
              <h2 className="mb-4 font-semibold text-[#143D2B]">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { href: "/voice-assistant", icon: Mic, label: "Voice Assistant", desc: "Speak naturally", variant: "copper" as const },
                  { href: "/voice-ledger", icon: BookOpen, label: "Voice Ledger", desc: "Review entries", variant: "secondary" as const },
                  { href: "/profit-leaks", icon: AlertTriangle, label: "Profit Leaks", desc: "Detect issues", variant: "secondary" as const },
                  { href: "/simulator", icon: BarChart3, label: "What-If Sim", desc: "Test decisions", variant: "secondary" as const },
                  { href: "/reports", icon: TrendingUp, label: "Reports", desc: "Export data", variant: "secondary" as const },
                  { href: "/advisor", icon: Mic, label: "AI Advisor", desc: "Ask questions", variant: "secondary" as const },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link key={action.href} href={action.href}>
                      <div className={`flex flex-col items-center rounded-2xl border p-3 text-center transition cursor-pointer ${
                        action.variant === "copper"
                          ? "border-[#E8CFAF] bg-[#F7ECDF]/55 hover:bg-[#F7ECDF]"
                          : "border-[#E4DFD5] bg-[#FAF7F2] hover:border-[#C9DBCF] hover:bg-[#E7EFEA]/50"
                      }`}>
                        <Icon className={`h-5 w-5 ${action.variant === "copper" ? "text-[#9A5E1F]" : "text-[#143D2B]"}`} />
                        <span className="mt-1.5 text-xs font-semibold text-[#1C2420]">{action.label}</span>
                        <span className="text-[10px] text-[#54625A]">{action.desc}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Recent Transactions */}
          {recentTxs.length > 0 && (
            <Card className="overflow-hidden p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-[#143D2B]">Recent Transactions</h2>
                <Link href="/transactions">
                  <Button variant="ghost" size="sm">View all</Button>
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#EFEAE0]">
                      {["Date", "Description", "Category", "Amount", "Status"].map((h) => (
                        <th key={h} className="pb-2 text-left text-xs font-semibold uppercase tracking-wider text-[#54625A]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0]">
                    {recentTxs.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#FAF7F2]">
                        <td className="py-2.5 pr-3 text-xs text-[#54625A]">
                          {formatDate(tx.transactionDate)}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-[#1C2420] max-w-[160px] truncate">
                          {tx.description}
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge tone="neutral">{tx.category}</Badge>
                        </td>
                        <td className={`py-2.5 pr-3 font-mono-num font-bold ${
                          tx.transactionType === "INCOME" ? "text-[#1D6F42]" : "text-[#9B2C2C]"
                        }`}>
                          {tx.transactionType === "INCOME" ? "+" : "−"}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                        <td className="py-2.5">
                          <Badge tone={tx.confirmationStatus === "CONFIRMED" ? "sage" : "copper"}>
                            {tx.confirmationStatus}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {activeBusiness && (
        <TransactionModal
          open={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          businessId={activeBusiness.id}
          onSaved={load}
        />
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  );
}
