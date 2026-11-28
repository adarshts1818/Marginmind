"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2 } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button, Card, Input, Select, Textarea } from "@/components/ui";
import {
  BUSINESS_CATEGORIES,
  CURRENCIES,
  FINANCIAL_YEAR_STARTS,
  SUPPORTED_LANGUAGES,
} from "@/lib/constants";

export default function BusinessSetupPage() {
  const router = useRouter();
  const [storeName, setStoreName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [category, setCategory] = useState<string>(BUSINESS_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [preferredLanguage, setPreferredLanguage] = useState("en-IN");
  const [financialYearStart, setFinancialYearStart] = useState("April");
  const [openingDate, setOpeningDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user?.name) {
          setOwnerName((prev) => prev || data.user.name);
        }
      })
      .catch(() => null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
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
        setError(data.error || "Unable to save business profile.");
        return;
      }
      router.push("/welcome");
    } catch {
      setError("Network error while saving your store profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <BrandLogo />
          <span className="rounded-full bg-[#E7EFEA] px-3 py-1 text-xs font-semibold text-[#143D2B]">
            Store Setup
          </span>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E7EFEA] text-[#143D2B]">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#143D2B]">
                Set Up Your Business Profile
              </h1>
              <p className="text-sm text-[#54625A]">
                Personalize MarginMind with your store details and preferred language.
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-[#F2C6C6] bg-[#FBEAEA] px-4 py-3 text-sm text-[#9B2C2C]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Store or Business Name *
              </label>
              <Input
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="e.g., ABC Supermarket"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Owner Name *
              </label>
              <Input
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g., Adarsh"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Business Category *
              </label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Business Location *
              </label>
              <Input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Anna Nagar, Chennai"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Preferred Language *
              </label>
              <Select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} — {lang.nativeName}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Preferred Currency *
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
                Financial Year Start *
              </label>
              <Select
                value={financialYearStart}
                onChange={(e) => setFinancialYearStart(e.target.value)}
              >
                {FINANCIAL_YEAR_STARTS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Business Opening Date{" "}
                <span className="font-normal text-[#7B8780]">(Optional)</span>
              </label>
              <Input
                type="date"
                value={openingDate}
                onChange={(e) => setOpeningDate(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Business Description{" "}
                <span className="font-normal text-[#7B8780]">(Optional)</span>
              </label>
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what your store sells or services you provide..."
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <Button type="submit" disabled={loading} size="lg" className="w-full">
                {loading ? "Saving your store..." : "Save Business & Continue"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
