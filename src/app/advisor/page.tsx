"use client";

import React, { useEffect, useState } from "react";
import { Bot, ShieldCheck } from "lucide-react";
import { AppShell, useAppContext } from "@/components/AppShell";
import { VoiceWorkbench } from "@/components/VoiceWorkbench";
import { Badge, Card } from "@/components/ui";
import { formatCurrency } from "@/lib/format";

function AdvisorContent() {
  const { activeBusiness } = useAppContext();
  const [snapshot, setSnapshot] = useState<{
    totalRevenue: number;
    totalExpenses: number;
    estimatedNetProfit: number;
    profitMargin: number;
    transactionCount: number;
  } | null>(null);

  useEffect(() => {
    if (!activeBusiness) return;
    fetch(`/api/analytics?businessId=${encodeURIComponent(activeBusiness.id)}&preset=all`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.analytics?.summary) setSnapshot(d.analytics.summary);
      });
  }, [activeBusiness]);

  const currency = activeBusiness?.currency ?? "INR";

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
          <Bot className="h-4 w-4" />
          AI Business Advisor
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
          Ask Plain-Language Profit Questions
        </h1>
        <p className="mt-1 text-sm text-[#54625A]">
          Answers are strictly grounded in {activeBusiness?.storeName}&rsquo;s verified database records — never invented numbers.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <VoiceWorkbench mode="advisor" />
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#143D2B]">
                Live Grounded Context
              </span>
              <Badge tone="sage">Verified DB</Badge>
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#54625A]">Total Revenue:</span>
                <span className="font-mono-num font-bold text-[#1D6F42]">
                  {snapshot ? formatCurrency(snapshot.totalRevenue, currency) : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#54625A]">Total Expenses:</span>
                <span className="font-mono-num font-bold text-[#9B2C2C]">
                  {snapshot ? formatCurrency(snapshot.totalExpenses, currency) : "—"}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#EFEAE0] pt-2">
                <span className="font-semibold text-[#143D2B]">Est. Net Profit:</span>
                <span className="font-mono-num font-bold text-[#143D2B]">
                  {snapshot ? formatCurrency(snapshot.estimatedNetProfit, currency) : "—"}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#54625A]">
                <span>Confirmed Entries:</span>
                <span className="font-mono-num font-semibold">
                  {snapshot?.transactionCount ?? 0}
                </span>
              </div>
            </div>
          </Card>

          <Card className="border-[#C9DBCF] bg-[#E7EFEA]/45 p-5 text-xs leading-relaxed text-[#35423B]">
            <div className="flex items-center gap-2 font-bold text-[#143D2B]">
              <ShieldCheck className="h-4 w-4" />
              Zero-Hallucination Financial Guardrail
            </div>
            <p className="mt-2">
              All calculations are computed deterministically on the backend before generating explanations. When records for a requested week or category do not exist yet, MarginMind clearly tells you what data is missing.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AdvisorPage() {
  return (
    <AppShell>
      <AdvisorContent />
    </AppShell>
  );
}
