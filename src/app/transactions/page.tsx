"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Download,
  Edit3,
  ListOrdered,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell, useAppContext } from "@/components/AppShell";
import { TransactionModal, EditableTransaction } from "@/components/TransactionModal";
import { Badge, Button, Card, Input, Select } from "@/components/ui";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";

interface Transaction {
  id: string;
  amount: number;
  transactionType: "INCOME" | "EXPENSE";
  category: string;
  description: string;
  transactionDate: string;
  paymentMethod: string;
  source: "VOICE" | "MANUAL";
  confirmationStatus: "CONFIRMED" | "PENDING" | "CANCELLED";
}

type DatePreset = "today" | "yesterday" | "last7" | "last30" | "thisMonth" | "all";

function TransactionsContent() {
  const { activeBusiness } = useAppContext();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [preset, setPreset] = useState<DatePreset>("last30");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editTx, setEditTx] = useState<Partial<EditableTransaction> | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const currency = activeBusiness?.currency ?? "INR";

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        businessId: activeBusiness.id,
        preset,
        limit: "300",
        ...(filterType !== "ALL" ? { type: filterType } : {}),
        ...(filterStatus !== "ALL" ? { status: filterStatus } : {}),
        ...(search ? { search } : {}),
      });
      const res = await fetch(`/api/transactions?${params}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, preset, filterType, filterStatus, search]);

  useEffect(() => { load(); }, [load]);

  const deleteTx = async (id: string) => {
    if (!confirm("Delete this transaction permanently?")) return;
    await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    load();
  };

  const handleExport = () => {
    if (!activeBusiness) return;
    const params = new URLSearchParams({
      businessId: activeBusiness.id,
      preset,
      ...(filterType !== "ALL" ? { type: filterType } : {}),
    });
    window.open(`/api/transactions/export?${params}`, "_blank");
  };

  const PRESETS: { key: DatePreset; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "last7", label: "Last 7 days" },
    { key: "last30", label: "Last 30 days" },
    { key: "thisMonth", label: "This month" },
    { key: "all", label: "All time" },
  ];

  const allCategories = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
            <ListOrdered className="h-4 w-4" />
            Transactions
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
            Transaction History
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
            <PlusCircle className="h-4 w-4" /> Add Transaction
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPreset(p.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  preset === p.key ? "bg-[#143D2B] text-white" : "border border-[#E4DFD5] bg-white text-[#35423B] hover:bg-[#E7EFEA]/60"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 md:ml-auto">
            <Select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="w-36">
              <option value="ALL">All Types</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </Select>
            <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-36">
              <option value="ALL">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PENDING">Pending</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
            <form
              onSubmit={(e) => { e.preventDefault(); setSearch(searchInput); }}
              className="flex gap-1.5"
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#7B8780]" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search..."
                  className="pl-9 w-44"
                />
              </div>
              <Button type="submit" variant="outline" size="sm">Search</Button>
            </form>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden p-5">
        <p className="mb-4 text-sm text-[#54625A]">
          {transactions.length} transaction{transactions.length !== 1 ? "s" : ""} found
        </p>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#D5E4DB] border-t-[#143D2B]" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#54625A]">
            No transactions match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EFEAE0]">
                  {["Date", "Description", "Category", "Type", "Payment", "Amount", "Status", "Source", "Actions"].map((h) => (
                    <th key={h} className="pb-2 text-left text-xs font-semibold uppercase tracking-wider text-[#54625A] pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF7F2]">
                    <td className="py-2.5 pr-3 text-xs text-[#54625A] whitespace-nowrap">{formatDate(tx.transactionDate)}</td>
                    <td className="py-2.5 pr-3 max-w-[160px]">
                      <span className="block truncate font-medium text-[#1C2420]">{tx.description}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#54625A] whitespace-nowrap">{tx.category}</td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={tx.transactionType === "INCOME" ? "sage" : "danger"}>{tx.transactionType}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#54625A]">{tx.paymentMethod}</td>
                    <td className={`py-2.5 pr-3 font-mono-num font-bold whitespace-nowrap ${tx.transactionType === "INCOME" ? "text-[#1D6F42]" : "text-[#9B2C2C]"}`}>
                      {tx.transactionType === "INCOME" ? "+" : "−"}{formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={tx.confirmationStatus === "CONFIRMED" ? "sage" : "copper"}>{tx.confirmationStatus}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#54625A]">{tx.source}</td>
                    <td className="py-2.5">
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => { setEditTx(tx); setModalOpen(true); }} className="rounded-lg p-1.5 text-[#143D2B] hover:bg-[#E7EFEA] cursor-pointer" aria-label="Edit">
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => deleteTx(tx.id)} className="rounded-lg p-1.5 text-[#9B2C2C] hover:bg-[#FBEAEA] cursor-pointer" aria-label="Delete">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {activeBusiness && (
        <>
          <TransactionModal open={modalOpen} onClose={() => setModalOpen(false)} businessId={activeBusiness.id} initial={editTx} onSaved={load} />
          <TransactionModal open={addOpen} onClose={() => setAddOpen(false)} businessId={activeBusiness.id} onSaved={load} />
        </>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return <AppShell><TransactionsContent /></AppShell>;
}
