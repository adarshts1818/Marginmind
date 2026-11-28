"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Clock, Sparkles, Square, Volume2 } from "lucide-react";
import { AppShell, useAppContext } from "@/components/AppShell";
import { Badge, Button, Card, Input, Select } from "@/components/ui";
import { SUPPORTED_LANGUAGES } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";

interface BriefingItem {
  id: string;
  period: "DAILY" | "WEEKLY";
  periodLabel: string;
  summary: string;
  language: string;
  createdAt: string;
  metrics: {
    revenue: number;
    expenses: number;
    estimatedProfit: number;
    profitMargin: number;
    transactionCount: number;
    topExpenseCategory: string | null;
    alertCount: number;
  };
}

function BriefingsContent() {
  const { activeBusiness, refresh } = useAppContext();
  const [briefings, setBriefings] = useState<BriefingItem[]>([]);
  const [language, setLanguage] = useState("en-IN");
  const [briefingTime, setBriefingTime] = useState("20:00");
  const [generating, setGenerating] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    if (activeBusiness) {
      setLanguage(activeBusiness.preferredLanguage || "en-IN");
      setBriefingTime(activeBusiness.briefingTime || "20:00");
    }
  }, [activeBusiness]);

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    const res = await fetch(
      `/api/briefings?businessId=${encodeURIComponent(activeBusiness.id)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      setBriefings(data.briefings ?? []);
    }
  }, [activeBusiness]);

  useEffect(() => {
    load();
  }, [load]);

  const generate = async (period: "DAILY" | "WEEKLY") => {
    if (!activeBusiness) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/briefings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: activeBusiness.id,
          period,
          language,
        }),
      });
      if (res.ok) {
        await load();
      }
    } finally {
      setGenerating(false);
    }
  };

  const saveSchedule = async () => {
    if (!activeBusiness) return;
    await fetch(`/api/businesses/${activeBusiness.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ briefingTime, preferredLanguage: language }),
    });
    await refresh();
  };

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const listenBriefing = async (item: BriefingItem) => {
    stopSpeech();
    setSpeechNotice(null);
    const targetLang = item.language === "auto" ? "en-IN" : item.language;

    const res = await fetch("/api/voice/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: item.summary, language: targetLang }),
    });
    const data = await res.json();
    if (data.ok && data.audioBase64) {
      const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
      setSpeakingId(item.id);
      audio.onended = () => setSpeakingId(null);
      await audio.play();
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const voices = window.speechSynthesis.getVoices();
      const prefix = targetLang.split("-")[0].toLowerCase();
      const match = voices.find(
        (v) =>
          v.lang.toLowerCase() === targetLang.toLowerCase() ||
          v.lang.toLowerCase().startsWith(`${prefix}-`)
      );
      if (!match) {
        setSpeechNotice(
          `No local voice installed for ${targetLang}. Configure cloud TTS keys in .env or read the briefing card below.`
        );
        return;
      }
      const u = new SpeechSynthesisUtterance(item.summary);
      u.voice = match;
      u.lang = match.lang;
      u.onstart = () => setSpeakingId(item.id);
      u.onend = () => setSpeakingId(null);
      window.speechSynthesis.speak(u);
    }
  };

  const currency = activeBusiness?.currency ?? "INR";

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
          <Sparkles className="h-4 w-4" />
          Smart Briefings
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
          Daily &amp; Weekly Business Briefings
        </h1>
        <p className="mt-1 text-sm text-[#54625A]">
          Generate and listen to verified financial summaries for {activeBusiness?.storeName}.
        </p>
      </div>

      {/* Controls */}
      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Briefing Language
            </label>
            <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Preferred Time
            </label>
            <div className="flex gap-2">
              <Input
                type="time"
                value={briefingTime}
                onChange={(e) => setBriefingTime(e.target.value)}
              />
              <Button type="button" variant="outline" onClick={saveSchedule} title="Save time">
                <Clock className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:col-span-5 md:justify-end">
            <Button onClick={() => generate("DAILY")} disabled={generating}>
              Generate Daily Briefing
            </Button>
            <Button variant="secondary" onClick={() => generate("WEEKLY")} disabled={generating}>
              Generate Weekly Briefing
            </Button>
          </div>
        </div>
      </Card>

      {speechNotice && (
        <div className="rounded-xl border border-[#E8CFAF] bg-[#F7ECDF] px-4 py-3 text-xs font-medium text-[#7D4B16]">
          {speechNotice}
        </div>
      )}

      {briefings.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[#54625A]">
          No briefings generated yet. Click <strong>Generate Daily Briefing</strong> or{" "}
          <strong>Generate Weekly Briefing</strong> above.
        </Card>
      ) : (
        <div className="space-y-4">
          {briefings.map((item) => (
            <Card key={item.id} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Badge tone={item.period === "DAILY" ? "forest" : "copper"}>
                    {item.period}
                  </Badge>
                  <span className="text-sm font-semibold text-[#143D2B]">
                    {item.periodLabel}
                  </span>
                  <span className="text-xs text-[#54625A]">
                    · Generated {formatDate(item.createdAt, true)}
                  </span>
                </div>

                {speakingId === item.id ? (
                  <Button variant="danger" size="sm" onClick={stopSpeech}>
                    <Square className="h-3.5 w-3.5" />
                    Stop
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" onClick={() => listenBriefing(item)}>
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen Aloud
                  </Button>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#1C2420]">{item.summary}</p>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-[#E4DFD5] bg-[#FAF7F2] p-3.5 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-[#54625A]">Revenue</span>
                  <p className="font-mono-num font-bold text-[#1D6F42]">
                    {formatCurrency(item.metrics?.revenue ?? 0, currency)}
                  </p>
                </div>
                <div>
                  <span className="text-[#54625A]">Expenses</span>
                  <p className="font-mono-num font-bold text-[#9B2C2C]">
                    {formatCurrency(item.metrics?.expenses ?? 0, currency)}
                  </p>
                </div>
                <div>
                  <span className="text-[#54625A]">Est. Profit</span>
                  <p className="font-mono-num font-bold text-[#143D2B]">
                    {formatCurrency(item.metrics?.estimatedProfit ?? 0, currency)}
                  </p>
                </div>
                <div>
                  <span className="text-[#54625A]">Transactions</span>
                  <p className="font-mono-num font-bold text-[#1C2420]">
                    {item.metrics?.transactionCount ?? 0}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BriefingsPage() {
  return (
    <AppShell>
      <BriefingsContent />
    </AppShell>
  );
}
