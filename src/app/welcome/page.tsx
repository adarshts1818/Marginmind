"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  LayoutDashboard,
  Mic,
  Sparkles,
  Store,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Badge, Button, Card } from "@/components/ui";
import { formatCurrency } from "@/lib/format";

interface WelcomePayload {
  user: {
    id: string;
    name: string;
    hasCompletedWelcome: boolean;
  };
  business: {
    id: string;
    storeName: string;
    ownerName: string;
    category: string;
    location: string;
    currency: string;
  };
  todaySummary: {
    totalRevenue: number;
    totalExpenses: number;
    estimatedNetProfit: number;
    transactionCount: number;
  };
}

export default function WelcomePage() {
  const router = useRouter();
  const [data, setData] = useState<WelcomePayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (meRes.status === 401) {
          router.push("/login");
          return;
        }
        const me = await meRes.json();
        if (!me.activeBusiness) {
          router.push("/setup");
          return;
        }

        const analyticsRes = await fetch(
          `/api/analytics?businessId=${encodeURIComponent(me.activeBusiness.id)}&preset=today`,
          { cache: "no-store" }
        );
        const analytics = analyticsRes.ok ? await analyticsRes.json() : null;

        setData({
          user: me.user,
          business: me.activeBusiness,
          todaySummary: analytics?.todaySummary ?? {
            totalRevenue: 0,
            totalExpenses: 0,
            estimatedNetProfit: 0,
            transactionCount: 0,
          },
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  const proceedTo = async (path: string) => {
    if (data && !data.user.hasCompletedWelcome) {
      await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hasCompletedWelcome: true }),
      }).catch(() => null);
    }
    router.push(path);
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#D5E4DB] border-t-[#143D2B]" />
      </div>
    );
  }

  const todayStr = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF7F2] via-[#FAF7F2] to-[#E7EFEA]/65 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <BrandLogo />
          <Badge tone="sage">
            <Calendar className="h-3.5 w-3.5" />
            {todayStr}
          </Badge>
        </div>

        <Card className="overflow-hidden border-[#C9DBCF] shadow-[0_20px_50px_rgba(20,61,43,0.08)]">
          <div className="bg-[#143D2B] px-6 py-8 text-white sm:px-10 sm:py-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#F5C589]">
              <Sparkles className="h-3.5 w-3.5" />
              WELCOME TO MARGINMIND – {data.business.storeName.toUpperCase()}
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome, {data.business.ownerName}!
            </h1>
            <p className="mt-2 text-lg font-medium text-[#E7EFEA]">
              Your store, <span className="text-[#F5C589]">{data.business.storeName}</span>, is ready.
            </p>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80">
              Let&rsquo;s understand your business, protect your profits and grow smarter.
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-10">
            {/* Store & Today's Summary */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E4DFD5] bg-[#FAF7F2] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#54625A]">
                  <Store className="h-4 w-4 text-[#143D2B]" />
                  Active Business
                </div>
                <p className="mt-2 font-display text-xl font-bold text-[#143D2B]">
                  {data.business.storeName}
                </p>
                <p className="mt-0.5 text-xs text-[#54625A]">
                  {data.business.category} · {data.business.location}
                </p>
              </div>

              <div className="rounded-2xl border border-[#C9DBCF] bg-[#E7EFEA]/65 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#143D2B]">
                  Today&rsquo;s Financial Summary
                </p>
                {data.todaySummary.transactionCount > 0 ? (
                  <div className="mt-2 space-y-1 text-sm">
                    <p className="flex justify-between">
                      <span className="text-[#46534C]">Sales:</span>
                      <span className="font-mono-num font-bold text-[#1D6F42]">
                        {formatCurrency(data.todaySummary.totalRevenue, data.business.currency)}
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-[#46534C]">Expenses:</span>
                      <span className="font-mono-num font-semibold text-[#9B2C2C]">
                        {formatCurrency(data.todaySummary.totalExpenses, data.business.currency)}
                      </span>
                    </p>
                    <p className="flex justify-between border-t border-[#C9DBCF] pt-1">
                      <span className="font-medium text-[#143D2B]">Est. Profit:</span>
                      <span className="font-mono-num font-bold text-[#143D2B]">
                        {formatCurrency(
                          data.todaySummary.estimatedNetProfit,
                          data.business.currency
                        )}
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-[#46534C]">
                    No transactions recorded yet today. Press{" "}
                    <strong>Start Talking</strong> to record your first sale or expense in
                    seconds.
                  </p>
                )}
              </div>
            </div>

            {/* First Login Guided Walkthrough */}
            {!data.user.hasCompletedWelcome && (
              <div className="rounded-2xl border border-[#E8CFAF] bg-[#F7ECDF]/55 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#9A5E1F]">
                  Quick Guided Start
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {[
                    "1. Speak or type any sale or expense in Tamil, Hindi, English, Kannada, Malayalam, or Telugu.",
                    "2. Confirm extracted amounts before saving to protect your ledger accuracy.",
                    "3. Review Profit Leaks & What-If scenarios as your records grow.",
                  ].map((step) => (
                    <div
                      key={step}
                      className="flex items-start gap-2 rounded-xl bg-white/80 p-3 text-xs leading-relaxed text-[#35423B]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#143D2B]" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Prominent Actions */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button
                variant="copper"
                size="lg"
                onClick={() => proceedTo("/voice-assistant")}
                className="flex-1 text-base"
              >
                <Mic className="h-5 w-5" />
                Start Talking
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={() => proceedTo("/dashboard")}
                className="flex-1 text-base"
              >
                <LayoutDashboard className="h-5 w-5" />
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
