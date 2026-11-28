import { describe, expect, it } from "vitest";
import { processLocalMultilingualTurn } from "@/lib/ai/multilingual-nlu";
import { buildAnalyticsBundle, TransactionRecord } from "@/lib/finance/calculator";
import { detectProfitLeaks } from "@/lib/finance/leak-detector";

const sampleTransactions: TransactionRecord[] = [
  {
    id: "t1",
    amount: 12000,
    transactionType: "INCOME",
    category: "Product sales",
    description: "Weekly store sales",
    transactionDate: new Date(),
    paymentMethod: "CASH",
    source: "MANUAL",
    confirmationStatus: "CONFIRMED",
  },
  {
    id: "t2",
    amount: 4500,
    transactionType: "EXPENSE",
    category: "Supplier payments",
    description: "Supplier payment",
    transactionDate: new Date(),
    paymentMethod: "UPI",
    source: "MANUAL",
    confirmationStatus: "CONFIRMED",
  },
];

function runTurn(text: string, selectedLanguage = "auto", txs = sampleTransactions) {
  const analytics = buildAnalyticsBundle(txs);
  const leakReport = detectProfitLeaks(txs, "INR");
  return processLocalMultilingualTurn({
    text,
    selectedLanguage,
    storeName: "ABC Supermarket",
    currency: "INR",
    allTransactions: txs,
    analytics,
    leakReport,
  });
}

describe("Multilingual Voice NLU across all 6 Indian languages + code-switching", () => {
  it("understands Tamil-English (Tanglish) sales", () => {
    const res = runTurn("Innikki 5000 rupees sales aachu.", "ta-IN");
    expect(res.intent).toBe("RECORD_TRANSACTION");
    expect(res.extractedTransaction?.amount).toBe(5000);
    expect(res.extractedTransaction?.transactionType).toBe("INCOME");
    expect(res.extractedTransaction?.category).toBe("Product sales");
    expect(res.extractedTransaction?.needsClarification).toBe(false);
  });

  it("understands Hindi-English (Hinglish) purchase expense", () => {
    const res = runTurn("Aaj 2000 rupaye ka maal kharida.", "hi-IN");
    expect(res.intent).toBe("RECORD_TRANSACTION");
    expect(res.extractedTransaction?.amount).toBe(2000);
    expect(res.extractedTransaction?.transactionType).toBe("EXPENSE");
    expect(res.extractedTransaction?.category).toBe("Purchases");
  });

  it("understands English supplier payment", () => {
    const res = runTurn("I paid ₹1,500 to my supplier today.", "en-IN");
    expect(res.intent).toBe("RECORD_TRANSACTION");
    expect(res.extractedTransaction?.amount).toBe(1500);
    expect(res.extractedTransaction?.transactionType).toBe("EXPENSE");
    expect(res.extractedTransaction?.category).toBe("Supplier payments");
  });

  it("understands Kannada native script sales", () => {
    const res = runTurn("ಇಂದು ನಾನು ₹3,000 ಮಾರಾಟ ಮಾಡಿದ್ದೇನೆ.", "kn-IN");
    expect(res.detectedLanguage).toBe("kn-IN");
    expect(res.intent).toBe("RECORD_TRANSACTION");
    expect(res.extractedTransaction?.amount).toBe(3000);
    expect(res.extractedTransaction?.transactionType).toBe("INCOME");
  });

  it("understands Malayalam native script sales", () => {
    const res = runTurn("ഇന്ന് ₹2,000 വിൽപ്പന നടത്തി.", "ml-IN");
    expect(res.detectedLanguage).toBe("ml-IN");
    expect(res.intent).toBe("RECORD_TRANSACTION");
    expect(res.extractedTransaction?.amount).toBe(2000);
    expect(res.extractedTransaction?.transactionType).toBe("INCOME");
  });

  it("understands Telugu native script sales", () => {
    const res = runTurn("ఈరోజు ₹4,000 అమ్మకాలు జరిగాయి.", "te-IN");
    expect(res.detectedLanguage).toBe("te-IN");
    expect(res.intent).toBe("RECORD_TRANSACTION");
    expect(res.extractedTransaction?.amount).toBe(4000);
    expect(res.extractedTransaction?.transactionType).toBe("INCOME");
  });

  it("understands Hindi Devanagari native script sales", () => {
    const res = runTurn("आज मेरी दुकान में ₹5,000 की बिक्री हुई।", "hi-IN");
    expect(res.detectedLanguage).toBe("hi-IN");
    expect(res.intent).toBe("RECORD_TRANSACTION");
    expect(res.extractedTransaction?.amount).toBe(5000);
    expect(res.extractedTransaction?.transactionType).toBe("INCOME");
  });

  it("understands Tamil native script sales", () => {
    const res = runTurn("இன்று கடையில் ₹3,000 விற்பனை ஆனது.", "ta-IN");
    expect(res.detectedLanguage).toBe("ta-IN");
    expect(res.intent).toBe("RECORD_TRANSACTION");
    expect(res.extractedTransaction?.amount).toBe(3000);
    expect(res.extractedTransaction?.transactionType).toBe("INCOME");
  });

  it("asks for clarification when transaction type or amount is missing", () => {
    const noType = runTurn("5000 today", "en-IN");
    expect(noType.intent).toBe("CLARIFICATION_NEEDED");
    expect(noType.extractedTransaction?.needsClarification).toBe(true);

    const noAmount = runTurn("I paid rent today", "en-IN");
    expect(noAmount.intent).toBe("CLARIFICATION_NEEDED");
    expect(noAmount.extractedTransaction?.needsClarification).toBe(true);
  });

  it("answers advisor questions strictly from real DB records and handles empty data", () => {
    const ans = runTurn("How much did I pay my suppliers this week?", "en-IN");
    expect(ans.intent).toBe("FINANCIAL_QUESTION");
    expect(ans.replyText).toContain("4,500");

    const emptyAns = runTurn("How much did I earn this week?", "en-IN", []);
    expect(emptyAns.intent).toBe("FINANCIAL_QUESTION");
    expect(emptyAns.replyText).toContain("no confirmed transactions");
  });

  it("simulates What-If questions without touching transactions", () => {
    const sim = runTurn("What if I increase my product price by 10%?", "en-IN");
    expect(sim.intent).toBe("WHAT_IF_SIMULATION");
    expect(sim.simulationResult?.proposed.revenue).toBe(13200);
  });
});
