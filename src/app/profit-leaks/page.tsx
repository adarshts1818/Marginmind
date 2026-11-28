"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, EyeOff, RefreshCw, ShieldAlert } from "lucide-react";
import { AppShell, useAppContext } from "@/components/AppShell";
import { Badge, Button, Card } from "@/components/ui";
import { formatCurrency } from "@/lib/format";

interface FinancialAlert {
  id: string;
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
  aiExplanation: string | null;
  severity: "LOW" | "MEDIUM" | "HIGH";
  status: "ACTIVE" | "REVIEWED" | "DISMISSED";
}

function ProfitLeaksContent() {
  const { activeBusiness } = useAppContext();
  const [alerts, setAlerts] = useState<FinancialAlert[]>([]);
  const [hasSufficientData, setHasSufficientData] = useState(true);
  const [insufficientReason, setInsufficientReason] = useState<string | null>(null);
  const [analyzedCount, setAnalyzedCount] = useState(0);
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "REVIEWED" | "DISMISSED">("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/profit-leaks?businessId=${encodeURIComponent(activeBusiness.id)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setAlerts(data.alerts ?? []);
        setHasSufficientData(Boolean(data.hasSufficientData));
        setInsufficientReason(data.insufficientDataReason ?? null);
        setAnalyzedCount(data.analyzedTransactionCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [activeBusiness]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: string, status: "ACTIVE" | "REVIEWED" | "DISMISSED") => {
    await fetch(`/api/profit-leaks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };

  const currency = activeBusiness?.currency ?? "INR";
  const visibleAlerts = alerts.filter((a) => filter === "ALL" || a.status === filter);

  const formatMetricVal = (alert: FinancialAlert, val: number) => {
    if (alert.metricName.includes("%") || alert.metricName.includes("Share")) {
      return `${val.toFixed(1)}%`;
    }
    return formatCurrency(val, currency);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
            <AlertTriangle className="h-4 w-4" />
            Profit Leak Detection
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
            Automated Margin &amp; Expense Watchdog
          </h1>
          <p className="mt-1 text-sm text-[#54625A]">
            Analyzed {analyzedCount} confirmed transactions for {activeBusiness?.storeName} to spot cost spikes, recurring creep, and declining sales.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Re-scan Ledger
        </Button>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {(["ALL", "ACTIVE", "REVIEWED", "DISMISSED"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              filter === tab
                ? "bg-[#143D2B] text-white"
                : "border border-[#E4DFD5] bg-white text-[#35423B] hover:bg-[#E7EFEA]/60"
            }`}
          >
            {tab} ({tab === "ALL" ? alerts.length : alerts.filter((a) => a.status === tab).length})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D5E4DB] border-t-[#143D2B]" />
        </div>
      ) : !hasSufficientData && alerts.length === 0 ? (
        <Card className="p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#C4833D]" />
          <h2 className="mt-3 font-display text-xl font-bold text-[#143D2B]">
            More Historical Records Needed
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#54625A]">
            {insufficientReason ||
              "Keep recording daily sales and expenses across periods so MarginMind can detect verified changes."}
          </p>
        </Card>
      ) : visibleAlerts.length === 0 ? (
        <Card className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#1D6F42]" />
          <h2 className="mt-3 font-display text-xl font-bold text-[#143D2B]">
            No Alerts in This View
          </h2>
          <p className="mt-1 text-sm text-[#54625A]">
            {filter === "ALL"
              ? "No profit leaks detected in your current recorded transactions."
              : `No alerts marked as ${filter.toLowerCase()}.`}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {visibleAlerts.map((alert) => (
            <Card key={alert.id} className="p-5 sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        alert.severity === "HIGH"
                          ? "danger"
                          : alert.severity === "MEDIUM"
                          ? "copper"
                          : "neutral"
                      }
                    >
                      {alert.severity} SEVERITY
                    </Badge>
                    <Badge tone={alert.status === "ACTIVE" ? "forest" : "sage"}>
                      {alert.status}
                    </Badge>
                    <span className="text-xs font-medium text-[#54625A]">
                      {alert.comparisonPeriod}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-bold text-[#143D2B]">
                      {alert.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[#1C2420]">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#143D2B]">
                        Verified Numerical Change:{" "}
                      </span>
                      {alert.description}
                    </p>
                  </div>

                  {/* Numbers Comparison Strip */}
                  <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#E4DFD5] bg-[#FAF7F2] p-3.5 text-sm">
                    <div>
                      <p className="text-[11px] text-[#54625A]">Previous</p>
                      <p className="font-mono-num font-semibold text-[#1C2420]">
                        {formatMetricVal(alert, alert.previousValue)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#54625A]">Current</p>
                      <p className="font-mono-num font-bold text-[#143D2B]">
                        {formatMetricVal(alert, alert.currentValue)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#54625A]">Difference</p>
                      <p
                        className={`font-mono-num font-bold ${
                          alert.alertType === "DECLINING_SALES" || alert.alertType === "MARGIN_DROP"
                            ? "text-[#9B2C2C]"
                            : alert.percentageChange > 0
                            ? "text-[#9B2C2C]"
                            : "text-[#1D6F42]"
                        }`}
                      >
                        {alert.percentageChange > 0 ? "+" : ""}
                        {alert.percentageChange.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 text-xs leading-relaxed">
                    <div className="rounded-xl bg-[#E7EFEA]/55 p-3">
                      <p className="font-bold text-[#143D2B]">Why it matters</p>
                      <p className="mt-0.5 text-[#35423B]">{alert.whyItMatters}</p>
                    </div>
                    <div className="rounded-xl bg-[#F7ECDF]/65 p-3">
                      <p className="font-bold text-[#9A5E1F]">Suggested next step</p>
                      <p className="mt-0.5 text-[#35423B]">{alert.suggestedNextStep}</p>
                    </div>
                  </div>

                  {alert.aiExplanation && (
                    <p className="text-[11px] italic text-[#54625A]">
                      {alert.aiExplanation}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 lg:flex-col">
                  {alert.status !== "REVIEWED" && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => updateStatus(alert.id, "REVIEWED")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Reviewed
                    </Button>
                  )}
                  {alert.status !== "DISMISSED" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateStatus(alert.id, "DISMISSED")}
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      Dismiss
                    </Button>
                  )}
                  {alert.status !== "ACTIVE" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateStatus(alert.id, "ACTIVE")}
                    >
                      Reopen
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProfitLeaksPage() {
  return (
    <AppShell>
      <ProfitLeaksContent />
    </AppShell>
  );
}
