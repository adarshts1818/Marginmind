"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from "@/lib/constants";

export interface EditableTransaction {
  id?: string;
  amount: number | string;
  transactionType: "INCOME" | "EXPENSE";
  category: string;
  description: string;
  transactionDate: string;
  paymentMethod: string;
  source?: "VOICE" | "MANUAL";
  confirmationStatus?: "CONFIRMED" | "PENDING" | "CANCELLED";
  voiceTranscript?: string | null;
}

export function TransactionModal({
  open,
  onClose,
  businessId,
  initial,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  businessId: string;
  initial?: Partial<EditableTransaction> | null;
  onSaved: () => void;
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [transactionType, setTransactionType] = useState<"INCOME" | "EXPENSE">(
    initial?.transactionType ?? "INCOME"
  );
  const [amount, setAmount] = useState(
    initial?.amount !== undefined ? String(initial.amount) : ""
  );
  const [category, setCategory] = useState(
    initial?.category ??
      (initial?.transactionType === "EXPENSE"
        ? EXPENSE_CATEGORIES[0]
        : INCOME_CATEGORIES[0])
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [transactionDate, setTransactionDate] = useState(
    initial?.transactionDate ? initial.transactionDate.slice(0, 10) : todayStr
  );
  const [paymentMethod, setPaymentMethod] = useState(
    initial?.paymentMethod ?? "CASH"
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const type = initial?.transactionType ?? "INCOME";
    setTransactionType(type);
    setAmount(initial?.amount !== undefined ? String(initial.amount) : "");
    setCategory(
      initial?.category ??
        (type === "EXPENSE" ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0])
    );
    setDescription(initial?.description ?? "");
    setTransactionDate(
      initial?.transactionDate ? initial.transactionDate.slice(0, 10) : todayStr
    );
    setPaymentMethod(initial?.paymentMethod ?? "CASH");
    setError("");
  }, [open, initial, todayStr]);

  if (!open) return null;

  const categoryOptions =
    transactionType === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: "INCOME" | "EXPENSE") => {
    setTransactionType(nextType);
    setCategory(
      nextType === "INCOME" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const isEdit = Boolean(initial?.id);
      const endpoint = isEdit
        ? `/api/transactions/${initial!.id}`
        : "/api/transactions";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          amount: Number(amount),
          transactionType,
          category,
          description: description.trim() || `${category} entry`,
          transactionDate,
          paymentMethod,
          source: initial?.source ?? "MANUAL",
          confirmationStatus: "CONFIRMED",
          voiceTranscript: initial?.voiceTranscript ?? null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save transaction.");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Network error while saving transaction.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-lg rounded-3xl border border-[#E4DFD5] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
          <h2 className="font-display text-xl font-bold text-[#143D2B]">
            {initial?.id ? "Edit Transaction" : "Record Transaction"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-[#54625A] hover:bg-[#FAF7F2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[#F2C6C6] bg-[#FBEAEA] px-4 py-2.5 text-sm text-[#9B2C2C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#FAF7F2] p-1.5 border border-[#E4DFD5]">
            <button
              type="button"
              onClick={() => handleTypeChange("INCOME")}
              className={`rounded-xl py-2 text-sm font-semibold transition cursor-pointer ${
                transactionType === "INCOME"
                  ? "bg-[#143D2B] text-white shadow-sm"
                  : "text-[#54625A] hover:text-[#143D2B]"
              }`}
            >
              Income / Sale
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("EXPENSE")}
              className={`rounded-xl py-2 text-sm font-semibold transition cursor-pointer ${
                transactionType === "EXPENSE"
                  ? "bg-[#B83B3B] text-white shadow-sm"
                  : "text-[#54625A] hover:text-[#B83B3B]"
              }`}
            >
              Expense / Cost
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Amount *
              </label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g., 5000"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Date *
              </label>
              <Input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Category *
              </label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
                Payment Method
              </label>
              <Select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#35423B]">
              Description *
            </label>
            <Textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Counter cash sales or Wholesale rice stock"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : initial?.id ? "Save Changes" : "Save Transaction"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
