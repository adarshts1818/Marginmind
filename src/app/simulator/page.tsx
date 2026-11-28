"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Info,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell, useAppContext } from "@/components/AppShell";
import { Badge, Button, Card, Input } from "@/components/ui";
import { formatCurrency } from "@/lib/format";
import { SimulationResult } from "@/lib/finance/simulator";

interface SavedScenario {
  id: string;
  scenarioName: string;
  calculatedResults: SimulationResult;
  createdAt: string;
}

const DEFAULT_PARAMS = {
  scenarioName: "Custom Business Decision",
  priceChangePct: 0,
  salesVolumeChangePct: 0,
  supplierCostChangePct: 0,
  transportCostChangePct: 0,
  discountPct: 0,
  monthlyRentDelta: 0,
  monthlyStaffDelta: 0,
  otherExpenseDelta: 0,
  periodDays: 30,
};

function SimulatorContent() {
  const { activeBusiness } = useAppContext();
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [voicePrompt, setVoicePrompt] = useState("");
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [loading, setLoading] = useState(false);

  const currency = activeBusiness?.currency ?? "INR";

  const loadSaved = useCallback(async () => {
    if (!activeBusiness) return;
    const res = await fetch(
      `/api/simulator?businessId=${encodeURIComponent(activeBusiness.id)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      setSavedScenarios(data.scenarios ?? []);
    }
  }, [activeBusiness]);

  const runSimulation = useCallback(
    async (customParams = params, save = false) => {
      if (!activeBusiness) return;
      setLoading(true);
      try {
        const res = await fetch("/api/simulator", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessId: activeBusiness.id,
            ...customParams,
            save,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setResult(data.result);
          if (save) await loadSaved();
        }
      } finally {
        setLoading(false);
      }
    },
    [activeBusiness, params, loadSaved]
  );

  useEffect(() => {
    loadSaved();
    runSimulation(DEFAULT_PARAMS, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBusiness?.id]);

  const applyPreset = (name: string, patch: Partial<typeof DEFAULT_PARAMS>) => {
    const next = { ...DEFAULT_PARAMS, ...patch, scenarioName: name };
    setParams(next);
    runSimulation(next, false);
  };

  const runVoiceScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || !voicePrompt.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/voice/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: activeBusiness.id,
          message: voicePrompt.trim(),
          language: activeBusiness.preferredLanguage,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.result?.extractedSimulation) {
          const next = { ...DEFAULT_PARAMS, ...data.result.extractedSimulation };
          setParams(next);
        }
        if (data.result?.simulationResult) {
          setResult(data.result.simulationResult);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const deleteScenario = async (id: string) => {
    await fetch(`/api/simulator?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    loadSaved();
  };

  const comparisonData = result
    ? [
        { metric: "Revenue", Baseline: result.baseline.revenue, Simulated: result.proposed.revenue },
        { metric: "Expenses", Baseline: result.baseline.expenses, Simulated: result.proposed.expenses },
        { metric: "Est. Profit", Baseline: result.baseline.profit, Simulated: result.proposed.profit },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
            <SlidersHorizontal className="h-4 w-4" />
            What-If Financial Simulator
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
            Test Business Decisions Before You Commit
          </h1>
          <p className="mt-1 text-sm text-[#54625A]">
            Hypothetical estimates only — simulated changes never alter your actual saved ledger.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setParams(DEFAULT_PARAMS);
            runSimulation(DEFAULT_PARAMS, false);
          }}
        >
          <RotateCcw className="h-4 w-4" />
          Reset Simulator
        </Button>
      </div>

      {/* Quick Scenario Presets + Natural Language Scenario Input */}
      <Card className="p-5 space-y-4">
        <form onSubmit={runVoiceScenario} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={voicePrompt}
            onChange={(e) => setVoicePrompt(e.target.value)}
            placeholder="Ask a what-if question (e.g., What if I increase my product price by 10%?)"
          />
          <Button type="submit" variant="copper" disabled={loading || !voicePrompt.trim()}>
            <Sparkles className="h-4 w-4" />
            Simulate Question
          </Button>
        </form>

        <div className="flex flex-wrap gap-2">
          {[
            { label: "Price +10%", patch: { priceChangePct: 10 } },
            { label: "Supplier Cost -15%", patch: { supplierCostChangePct: -15 } },
            { label: "Sales -20%", patch: { salesVolumeChangePct: -20 } },
            { label: "Hire Employee (+₹12,000/mo)", patch: { monthlyStaffDelta: 12000 } },
            { label: "Rent +₹3,000/mo", patch: { monthlyRentDelta: 3000 } },
            { label: "Transport -25%", patch: { transportCostChangePct: -25 } },
            { label: "Offer 10% Discount", patch: { discountPct: 10 } },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.label, preset.patch)}
              className="rounded-xl border border-[#DFD8CA] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#143D2B] hover:border-[#143D2B] hover:bg-[#E7EFEA] cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Manual Sliders */}
        <Card className="p-5 space-y-4 lg:col-span-5">
          <h2 className="font-semibold text-[#143D2B]">Configure Scenario Assumptions</h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#35423B]">Scenario Name</label>
            <Input
              value={params.scenarioName}
              onChange={(e) => setParams({ ...params, scenarioName: e.target.value })}
            />
          </div>

          {[
            { key: "priceChangePct" as const, label: "Product Price Change (%)", min: -50, max: 100 },
            { key: "salesVolumeChangePct" as const, label: "Sales Volume Change (%)", min: -80, max: 150 },
            { key: "supplierCostChangePct" as const, label: "Supplier Cost Change (%)", min: -60, max: 100 },
            { key: "transportCostChangePct" as const, label: "Transport Cost Change (%)", min: -80, max: 100 },
            { key: "discountPct" as const, label: "Customer Discount Offered (%)", min: 0, max: 60 },
          ].map((ctrl) => (
            <div key={ctrl.key}>
              <div className="flex justify-between text-xs font-medium text-[#35423B]">
                <span>{ctrl.label}</span>
                <span className="font-mono-num font-bold text-[#143D2B]">
                  {params[ctrl.key] > 0 ? `+${params[ctrl.key]}%` : `${params[ctrl.key]}%`}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={params[ctrl.key]}
                onChange={(e) => setParams({ ...params, [ctrl.key]: Number(e.target.value) })}
                className="mt-1 w-full accent-[#143D2B]"
              />
            </div>
          ))}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#35423B]">Rent Change / Mo</label>
              <Input
                type="number"
                value={params.monthlyRentDelta}
                onChange={(e) => setParams({ ...params, monthlyRentDelta: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#35423B]">Staff Cost / Mo</label>
              <Input
                type="number"
                value={params.monthlyStaffDelta}
                onChange={(e) => setParams({ ...params, monthlyStaffDelta: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <Button onClick={() => runSimulation(params, false)} disabled={loading} className="flex-1">
              Calculate Estimate
            </Button>
            <Button variant="secondary" onClick={() => runSimulation(params, true)} disabled={loading}>
              <Save className="h-4 w-4" />
              Save &amp; Compare
            </Button>
          </div>
        </Card>

        {/* Results Panel */}
        <div className="space-y-5 lg:col-span-7">
          {result && (
            <>
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Badge tone="copper">Estimate Only — Not a Guaranteed Prediction</Badge>
                    <h2 className="mt-2 font-display text-xl font-bold text-[#143D2B]">
                      {result.scenarioName}
                    </h2>
                  </div>
                  <span className="text-xs text-[#54625A]">Baseline: {result.baseline.periodLabel}</span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#E4DFD5] bg-[#FAF7F2] p-4">
                    <p className="text-xs text-[#54625A]">Estimated New Revenue</p>
                    <p className="font-mono-num mt-1 text-lg font-bold text-[#1C2420]">
                      {formatCurrency(result.proposed.revenue, currency)}
                    </p>
                    <p className="text-xs font-medium text-[#54625A]">
                      vs {formatCurrency(result.baseline.revenue, currency)} ({result.delta.revenueDiff >= 0 ? "+" : ""}
                      {formatCurrency(result.delta.revenueDiff, currency)})
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E4DFD5] bg-[#FAF7F2] p-4">
                    <p className="text-xs text-[#54625A]">Estimated New Expenses</p>
                    <p className="font-mono-num mt-1 text-lg font-bold text-[#1C2420]">
                      {formatCurrency(result.proposed.expenses, currency)}
                    </p>
                    <p className="text-xs font-medium text-[#54625A]">
                      vs {formatCurrency(result.baseline.expenses, currency)} ({result.delta.expensesDiff >= 0 ? "+" : ""}
                      {formatCurrency(result.delta.expensesDiff, currency)})
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#C9DBCF] bg-[#E7EFEA]/65 p-4">
                    <p className="text-xs font-semibold text-[#143D2B]">Estimated New Profit</p>
                    <p className="font-mono-num mt-1 text-lg font-bold text-[#143D2B]">
                      {formatCurrency(result.proposed.profit, currency)}
                    </p>
                    <p className={`text-xs font-bold ${result.delta.profitDiff >= 0 ? "text-[#1D6F42]" : "text-[#9B2C2C]"}`}>
                      {result.delta.profitDiff >= 0 ? "+" : ""}
                      {formatCurrency(result.delta.profitDiff, currency)} ({result.proposed.margin.toFixed(1)}% margin)
                    </p>
                  </div>
                </div>

                {/* Comparison Chart */}
                <div className="mt-5">
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={comparisonData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                      <XAxis dataKey="metric" tick={{ fontSize: 12, fill: "#35423B" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#54625A" }} tickFormatter={(v) => formatCurrency(v, currency, { compact: true })} />
                      <Tooltip formatter={(v: number) => [formatCurrency(v, currency)]} />
                      <Bar dataKey="Baseline" fill="#8EA898" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Simulated" fill="#143D2B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Assumptions */}
                <div className="mt-4 rounded-2xl bg-[#FAF7F2] p-4 border border-[#E4DFD5]">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#143D2B]">
                    Assumptions Used
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#35423B]">
                    {result.assumptions.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 flex items-start gap-2 text-[11px] text-[#54625A]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{result.disclaimer}</span>
                </div>
              </Card>
            </>
          )}

          {/* Saved Scenarios Comparison */}
          {savedScenarios.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-3 font-semibold text-[#143D2B]">
                Saved Scenarios Comparison ({savedScenarios.length})
              </h3>
              <div className="space-y-2.5">
                {savedScenarios.map((sc) => (
                  <div
                    key={sc.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DFD5] bg-[#FAF7F2] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#143D2B]">{sc.scenarioName}</p>
                      <p className="text-[#54625A]">
                        Est. Profit: {formatCurrency(sc.calculatedResults.proposed.profit, currency)} (
                        {sc.calculatedResults.delta.profitDiff >= 0 ? "+" : ""}
                        {formatCurrency(sc.calculatedResults.delta.profitDiff, currency)})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteScenario(sc.id)}
                      className="rounded-lg p-1.5 text-[#9B2C2C] hover:bg-[#FBEAEA] cursor-pointer"
                      aria-label="Delete scenario"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SimulatorPage() {
  return (
    <AppShell>
      <SimulatorContent />
    </AppShell>
  );
}
