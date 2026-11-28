"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, Settings, ShieldAlert, Trash2 } from "lucide-react";
import { AppShell, useAppContext } from "@/components/AppShell";
import { Button, Card, Input, Select } from "@/components/ui";
import { CURRENCIES, SUPPORTED_LANGUAGES } from "@/lib/constants";

function SettingsContent() {
  const router = useRouter();
  const { user, activeBusiness, refresh } = useAppContext();

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("en-IN");
  const [currency, setCurrency] = useState("INR");
  const [briefingTime, setBriefingTime] = useState("20:00");
  const [voiceAutoSpeak, setVoiceAutoSpeak] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setMobile(user.mobile ?? "");
    }
    if (activeBusiness) {
      setPreferredLanguage(activeBusiness.preferredLanguage);
      setCurrency(activeBusiness.currency);
      setBriefingTime(activeBusiness.briefingTime);
      setVoiceAutoSpeak(activeBusiness.voiceAutoSpeak);
      setNotificationsEnabled(activeBusiness.notificationsEnabled);
    }
  }, [user, activeBusiness]);

  const savePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");

    const accRes = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, mobile: mobile || null }),
    });

    if (!accRes.ok) {
      const d = await accRes.json();
      setErrorMsg(d.error || "Failed to update owner profile.");
      return;
    }

    if (activeBusiness) {
      const bizRes = await fetch(`/api/businesses/${activeBusiness.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredLanguage,
          currency,
          briefingTime,
          voiceAutoSpeak,
          notificationsEnabled,
        }),
      });
      if (!bizRes.ok) {
        const d = await bizRes.json();
        setErrorMsg(d.error || "Failed to update store preferences.");
        return;
      }
    }

    await refresh();
    setStatusMsg("Settings saved and remembered across sessions.");
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");

    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to change password.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setStatusMsg(data.message);
  };

  const deleteAccount = async () => {
    if (
      !confirm(
        "Are you absolutely sure? This permanently deletes your owner account, all stores, transactions, briefings, and voice history."
      )
    ) {
      return;
    }
    const res = await fetch("/api/account", { method: "DELETE" });
    if (res.ok) {
      router.push("/");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
          <Settings className="h-4 w-4" />
          Settings &amp; Privacy
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
          Account, Voice &amp; Security Settings
        </h1>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C9DBCF] bg-[#E7EFEA] px-4 py-3 text-sm text-[#143D2B]">
          <CheckCircle2 className="h-4 w-4" />
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-[#F2C6C6] bg-[#FBEAEA] px-4 py-3 text-sm text-[#9B2C2C]">
          {errorMsg}
        </div>
      )}

      {/* Owner & Voice Preferences */}
      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-[#143D2B]">
          Owner Profile &amp; Voice Assistant Preferences
        </h2>
        <form onSubmit={savePreferences} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Owner Full Name
            </label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Mobile Number
            </label>
            <Input value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Preferred Language (Remembered)
            </label>
            <Select value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Preferred Currency
            </label>
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Daily Briefing Time
            </label>
            <Input type="time" value={briefingTime} onChange={(e) => setBriefingTime(e.target.value)} />
          </div>
          <div className="flex flex-col justify-center gap-2 pt-2 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={voiceAutoSpeak}
                onChange={(e) => setVoiceAutoSpeak(e.target.checked)}
                className="h-4 w-4 accent-[#143D2B]"
              />
              Automatically read assistant replies aloud
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#143D2B]"
              />
              Enable profit leak &amp; briefing alerts
            </label>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit">Save Preferences</Button>
          </div>
        </form>
      </Card>

      {/* Password Update */}
      <Card className="p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#143D2B]" />
          <h2 className="font-display text-lg font-bold text-[#143D2B]">Change Password</h2>
        </div>
        <form onSubmit={changePassword} className="mt-4 grid gap-4 sm:grid-cols-3">
          <Input
            type="password"
            required
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            type="password"
            required
            minLength={8}
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Input
            type="password"
            required
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <div className="sm:col-span-3">
            <Button type="submit" variant="secondary">
              Update Password
            </Button>
          </div>
        </form>
      </Card>

      {/* Privacy & Data Deletion */}
      <Card className="border-[#F2C6C6] p-6">
        <div className="flex items-center gap-2 text-[#9B2C2C]">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="font-display text-lg font-bold">
            Privacy Protection &amp; Account Deletion
          </h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#46534C]">
          MarginMind never stores raw voice audio recordings on disk or in the database.
          Voice audio is processed in-memory only for speech-to-text conversion, and all
          financial records are isolated by owner account. Deleting your account removes
          every business, transaction, scenario, alert, briefing, and voice transcript
          permanently.
        </p>
        <div className="mt-4">
          <Button variant="danger" onClick={deleteAccount}>
            <Trash2 className="h-4 w-4" />
            Permanently Delete My Account
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsContent />
    </AppShell>
  );
}
