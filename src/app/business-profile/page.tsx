"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, CheckCircle2, PlusCircle, Trash2 } from "lucide-react";
import { AppShell, useAppContext } from "@/components/AppShell";
import { Badge, Button, Card, Input, Select, Textarea } from "@/components/ui";
import {
  BUSINESS_CATEGORIES,
  CURRENCIES,
  FINANCIAL_YEAR_STARTS,
  SUPPORTED_LANGUAGES,
} from "@/lib/constants";

function BusinessProfileContent() {
  const { activeBusiness, businesses, refresh, switchBusiness } = useAppContext();
  const [storeName, setStoreName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [category, setCategory] = useState<string>(BUSINESS_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [preferredLanguage, setPreferredLanguage] = useState("en-IN");
  const [financialYearStart, setFinancialYearStart] = useState("April");
  const [openingDate, setOpeningDate] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!activeBusiness) return;
    setStoreName(activeBusiness.storeName);
    setOwnerName(activeBusiness.ownerName);
    setCategory(activeBusiness.category);
    setDescription(activeBusiness.description ?? "");
    setLocation(activeBusiness.location);
    setCurrency(activeBusiness.currency);
    setPreferredLanguage(activeBusiness.preferredLanguage);
    setFinancialYearStart(activeBusiness.financialYearStart);
    setOpeningDate(activeBusiness.openingDate ? activeBusiness.openingDate.slice(0, 10) : "");
  }, [activeBusiness]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      const res = await fetch(`/api/businesses/${activeBusiness.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName,
          ownerName,
          category,
          description: description || null,
          location,
          currency,
          preferredLanguage,
          financialYearStart,
          openingDate: openingDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to update store profile.");
        return;
      }
      setStatusMsg("Store profile updated successfully.");
      await refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBusiness = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" and ALL of its transactions permanently?`)) return;
    const res = await fetch(`/api/businesses/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
            <Building2 className="h-4 w-4" />
            Business Profile
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
            Manage Store Details &amp; Multiple Businesses
          </h1>
        </div>
        <Link href="/setup">
          <Button variant="copper" size="sm">
            <PlusCircle className="h-4 w-4" />
            Add Another Business
          </Button>
        </Link>
      </div>

      {/* Multi-business cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {businesses.map((b) => {
          const isActive = b.id === activeBusiness?.id;
          return (
            <Card
              key={b.id}
              className={`p-4 ${isActive ? "border-2 border-[#143D2B] bg-[#E7EFEA]/35" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-bold text-[#143D2B]">{b.storeName}</p>
                  <p className="text-xs text-[#54625A]">
                    {b.category} · {b.location}
                  </p>
                </div>
                {isActive && <Badge tone="forest">Active</Badge>}
              </div>
              <div className="mt-3 flex items-center gap-2">
                {!isActive && (
                  <Button size="sm" variant="secondary" onClick={() => switchBusiness(b.id)}>
                    Switch to Store
                  </Button>
                )}
                {businesses.length > 1 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteBusiness(b.id, b.storeName)}
                    className="text-[#9B2C2C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Edit Form */}
      <Card className="p-6">
        <h2 className="font-display text-xl font-bold text-[#143D2B]">
          Edit Active Business Profile
        </h2>

        {statusMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#C9DBCF] bg-[#E7EFEA] px-4 py-3 text-sm text-[#143D2B]">
            <CheckCircle2 className="h-4 w-4" />
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mt-4 rounded-xl border border-[#F2C6C6] bg-[#FBEAEA] px-4 py-3 text-sm text-[#9B2C2C]">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleUpdate} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Store Name
            </label>
            <Input required value={storeName} onChange={(e) => setStoreName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Owner Name
            </label>
            <Input required value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Business Category
            </label>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {BUSINESS_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Location
            </label>
            <Input required value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Preferred Language
            </label>
            <Select value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.name} ({l.nativeName})</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Currency
            </label>
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Financial Year Start
            </label>
            <Select value={financialYearStart} onChange={(e) => setFinancialYearStart(e.target.value)}>
              {FINANCIAL_YEAR_STARTS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Opening Date
            </label>
            <Input type="date" value={openingDate} onChange={(e) => setOpeningDate(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Description
            </label>
            <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Store Changes"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function BusinessProfilePage() {
  return (
    <AppShell>
      <BusinessProfileContent />
    </AppShell>
  );
}
