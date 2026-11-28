"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, Edit3, Mic, PlusCircle, Trash2 } from "lucide-react";
import { AppShell, useAppContext } from "@/components/AppShell";
import { VoiceWorkbench } from "@/components/VoiceWorkbench";
import { TransactionModal, EditableTransaction } from "@/components/TransactionModal";
import { Badge, Button, Card } from "@/components/ui";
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
  voiceTranscript?: string | null;
}

function VoiceLedgerContent() {
  const { activeBusiness } = useAppContext();
  const [voiceTxs, setVoiceTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [editTx, setEditTx] = useState<Partial<EditableTransaction> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/transactions?businessId=${encodeURIComponent(activeBusiness.id)}&source=VOICE&limit=100`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setVoiceTxs(data.transactions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeBusiness]);

  useEffect(() => { load(); }, [load]);

  const deleteTx = async (id: string) => {
    if (!confirm("Delete this voice-recorded transaction permanently?")) return;
    await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    load();
  };

  const currency = activeBusiness?.currency ?? "INR";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
            <BookOpen className="h-4 w-4" />
            Voice Ledger
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
            Voice-Recorded Transactions
          </h1>
          <p className="mt-1 text-sm text-[#54625A]">
            All transactions recorded via voice input appear here for review, editing, or deletion.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          <PlusCircle className="h-4 w-4" />
          Add Manually
        </Button>
      </div>

      {/* Voice Input Panel */}
      <VoiceWorkbench mode="voice" onTransactionConfirmed={load} />

      {/* Voice Transactions Table */}
      <Card className="overflow-hidden p-5">
        <h2 className="mb-4 font-semibold text-[#143D2B]">
          Voice Ledger Entries ({voiceTxs.length})
        </h2>
        {loading ? (
          <div className="flex justify-center py-6">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#D5E4DB] border-t-[#143D2B]" />
          </div>
        ) : voiceTxs.length === 0 ? (
          <div className="py-8 text-center">
            <Mic className="mx-auto h-10 w-10 text-[#C9DBCF]" />
            <p className="mt-2 text-sm text-[#54625A]">
              No voice transactions yet. Use the Voice Assistant above to record your first entry.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EFEAE0]">
                  {["Date", "Description", "Type", "Category", "Amount", "Status", "Actions"].map((h) => (
                    <th key={h} className="pb-2 text-left text-xs font-semibold uppercase tracking-wider text-[#54625A] pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {voiceTxs.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF7F2]">
                    <td className="py-2.5 pr-3 text-xs text-[#54625A]">{formatDate(tx.transactionDate)}</td>
                    <td className="py-2.5 pr-3 max-w-[160px]">
                      <p className="truncate font-medium text-[#1C2420]">{tx.description}</p>
                      {tx.voiceTranscript && (
                        <p className="truncate text-[10px] italic text-[#7B8780]">&ldquo;{tx.voiceTranscript}&rdquo;</p>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={tx.transactionType === "INCOME" ? "sage" : "danger"}>
                        {tx.transactionType}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#54625A]">{tx.category}</td>
                    <td className={`py-2.5 pr-3 font-mono-num font-bold ${tx.transactionType === "INCOME" ? "text-[#1D6F42]" : "text-[#9B2C2C]"}`}>
                      {tx.transactionType === "INCOME" ? "+" : "−"}{formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={tx.confirmationStatus === "CONFIRMED" ? "sage" : "copper"}>
                        {tx.confirmationStatus}
                      </Badge>
                    </td>
                    <td className="py-2.5">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setEditTx(tx); setModalOpen(true); }}
                          className="rounded-lg p-1.5 text-[#143D2B] hover:bg-[#E7EFEA] cursor-pointer"
                          aria-label="Edit transaction"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTx(tx.id)}
                          className="rounded-lg p-1.5 text-[#9B2C2C] hover:bg-[#FBEAEA] cursor-pointer"
                          aria-label="Delete transaction"
                        >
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
          <TransactionModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            businessId={activeBusiness.id}
            initial={editTx}
            onSaved={load}
          />
          <TransactionModal
            open={addOpen}
            onClose={() => setAddOpen(false)}
            businessId={activeBusiness.id}
            onSaved={load}
          />
        </>
      )}
    </div>
  );
}

export default function VoiceLedgerPage() {
  return (
    <AppShell>
      <VoiceLedgerContent />
    </AppShell>
  );
}
