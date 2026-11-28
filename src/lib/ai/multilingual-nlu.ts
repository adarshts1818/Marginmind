import { formatCurrency, roundMoney } from "@/lib/format";
import {
  AnalyticsBundle,
  buildAnalyticsBundle,
  resolveDateRange,
  TransactionRecord,
} from "@/lib/finance/calculator";
import { LeakDetectionReport } from "@/lib/finance/leak-detector";
import { runWhatIfSimulation } from "@/lib/finance/simulator";
import {
  AssistantResult,
  ExtractedSimulationPayload,
  ExtractedTransactionPayload,
} from "@/lib/ai/types";

export function detectTextLanguage(text: string): string {
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta-IN";
  if (/[\u0900-\u097F]/.test(text)) return "hi-IN";
  if (/[\u0C80-\u0CFF]/.test(text)) return "kn-IN";
  if (/[\u0D00-\u0D7F]/.test(text)) return "ml-IN";
  if (/[\u0C00-\u0C7F]/.test(text)) return "te-IN";

  const lower = text.toLowerCase();
  if (
    /\b(innikki|naalaikku|nethu|aachu|kadai|selavu|vilai|vikkiradhu|ruba|kaasu|sambalam|vadagai)\b/.test(
      lower
    )
  ) {
    return "ta-IN";
  }
  if (
    /\b(aaj|kal|maal|kharida|bikri|kharcha|dukaan|rupaye|becha|paisa|kiraya|bijli|kitna|kamaya)\b/.test(
      lower
    )
  ) {
    return "hi-IN";
  }
  return "en-IN";
}

function localizedMessage(
  lang: string,
  messages: Record<string, string>
): string {
  return messages[lang] ?? messages["en-IN"];
}

export function extractAmount(text: string): number | null {
  // Match currency / numeric amounts such as ₹5,000, Rs. 2000, 1500.50, 5k
  const normalized = text.replace(/,/g, "");

  // Check "5k" or "2.5k"
  const kMatch = normalized.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) {
    const val = parseFloat(kMatch[1]) * 1000;
    return Number.isFinite(val) && val > 0 ? roundMoney(val) : null;
  }

  // Check "5 lakh" / "2 thousand" / Indian language multipliers
  const multMatch = normalized.match(
    /(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|thousand|hazar|hazaar|aayiram|latcham|savira|laksham|vela)\b/i
  );
  if (multMatch) {
    const num = parseFloat(multMatch[1]);
    const unit = multMatch[2].toLowerCase();
    const factor =
      unit.startsWith("la") || unit === "latcham" ? 100000 : 1000;
    const val = num * factor;
    return Number.isFinite(val) && val > 0 ? roundMoney(val) : null;
  }

  // Filter out percentage numbers (e.g. "10%") when extracting currency
  const withoutPercentages = normalized.replace(/\d+(?:\.\d+)?\s*%/g, " ");
  const numMatches = withoutPercentages.match(/\d+(?:\.\d{1,2})?/g);
  if (!numMatches || numMatches.length === 0) return null;

  // Pick the largest reasonable monetary value (avoids picking "1" from "1 employee")
  const numbers = numMatches
    .map((m) => parseFloat(m))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (numbers.length === 0) return null;
  return roundMoney(Math.max(...numbers));
}

function extractRelativeDate(text: string, now = new Date()): string {
  const lower = text.toLowerCase();
  const dt = new Date(now);
  if (
    /\b(yesterday|nethu|netru|innale|ninne|ninna)\b/.test(lower) ||
    /நேற்று|कल|ನಿನ್ನೆ|ഇന്നലെ|నిన్న/.test(text)
  ) {
    dt.setDate(dt.getDate() - 1);
  }
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function extractPaymentMethod(
  text: string
): "CASH" | "UPI" | "BANK_TRANSFER" | "CARD" | "CREDIT" | "OTHER" {
  const lower = text.toLowerCase();
  if (/\b(upi|gpay|phonepe|paytm|qr)\b/.test(lower)) return "UPI";
  if (/\b(bank|neft|imps|rtgs|transfer|cheque)\b/.test(lower)) return "BANK_TRANSFER";
  if (/\b(card|debit|credit card|pos)\b/.test(lower)) return "CARD";
  if (/\b(credit|udhaar|udhar|kadan|baaki)\b/.test(lower)) return "CREDIT";
  return "CASH";
}

function detectTransactionSignals(text: string): {
  type: "INCOME" | "EXPENSE" | null;
  category: string | null;
  ambiguousCategory: boolean;
} {
  const lower = text.toLowerCase();

  // Specific Expense categories (multi-script + code-mixed)
  if (
    /\b(supplier|vendor|wholesaler|maal|stock|purchase|bought|kharida|kharidi|vaanginen|konda|konugolu)\b/.test(
      lower
    ) ||
    /सप्लायर|माल|खरीदा|கொள்முதல்|வாங்கினேன்|சப்ளையர்|ಖರೀದಿ|വാങ്ങി|కొనుగోలు/.test(
      text
    )
  ) {
    const isSupplier =
      /\b(supplier|vendor|wholesaler)\b/.test(lower) || /சப்ளையர்|सप्लायर/.test(text);
    const isGenericMaal = /\b(maal|kharida)\b/.test(lower) && !isSupplier;
    return {
      type: "EXPENSE",
      category: isSupplier ? "Supplier payments" : "Purchases",
      ambiguousCategory: isGenericMaal && /\b(something|stuff|items)\b/.test(lower),
    };
  }

  if (/\b(rent|kiraya|vadagai|baadige|vadaka|adde)\b/.test(lower) || /किराया|வாடகை|ಬಾಡಿಗೆ|വാടക|అద్దె/.test(text)) {
    return { type: "EXPENSE", category: "Rent", ambiguousCategory: false };
  }

  if (
    /\b(electricity|eb bill|power bill|current bill|bijli)\b/.test(lower) ||
    /बिजली|மின்சாரம்|ಕರೆಂಟ್|വൈദ്യുതി|కరెంట్/.test(text)
  ) {
    return { type: "EXPENSE", category: "Electricity", ambiguousCategory: false };
  }

  if (
    /\b(salary|wages|wage|staff|employee|worker|pagar|sambalam|tambala|shambalam|jeetham)\b/.test(
      lower
    ) ||
    /सैलरी|वेतन|சம்பளம்|ಸಂಬಳ|ശമ്പളം|జీతం/.test(text)
  ) {
    return { type: "EXPENSE", category: "Employee wages", ambiguousCategory: false };
  }

  if (
    /\b(transport|transportation|delivery|petrol|diesel|fuel|lorry|freight|auto)\b/.test(
      lower
    ) ||
    /போக்குவரத்து|ಸಾರಿಗೆ|യാത്ര|రవాణా/.test(text)
  ) {
    return { type: "EXPENSE", category: "Transportation", ambiguousCategory: false };
  }

  if (/\b(packaging|packing|boxes|carton|bags|covers)\b/.test(lower)) {
    return { type: "EXPENSE", category: "Packaging", ambiguousCategory: false };
  }

  if (/\b(maintenance|repair|repairs|plumber|electrician)\b/.test(lower)) {
    return { type: "EXPENSE", category: "Maintenance", ambiguousCategory: false };
  }

  if (/\b(marketing|advertisement|advertising|ads|poster|banner)\b/.test(lower)) {
    return { type: "EXPENSE", category: "Marketing", ambiguousCategory: false };
  }

  if (/\b(tax|taxes|gst|tds|duty)\b/.test(lower)) {
    return { type: "EXPENSE", category: "Taxes", ambiguousCategory: false };
  }

  // Income signals
  if (
    /\b(sale|sales|sold|revenue|income|earned|received|bikri|becha|kamai|virpanai)\b/.test(
      lower
    ) ||
    /बिक्री|விற்பனை|ಮಾರಾಟ|വിൽപ്പന|అమ్మకాలు|అమ్మాను/.test(text)
  ) {
    const isService = /\b(service|repair fee|consultation|labour charge)\b/.test(lower);
    return {
      type: "INCOME",
      category: isService ? "Service revenue" : "Product sales",
      ambiguousCategory: false,
    };
  }

  // Generic Expense words without clear category
  if (
    /\b(spent|expense|expenses|paid|kharcha|selavu|cost)\b/.test(lower) ||
    /खर्च|खर्चा|செலவு|ಖರ್ಚು|ചെലവ്|ఖర్చు/.test(text)
  ) {
    return { type: "EXPENSE", category: "Other expenses", ambiguousCategory: true };
  }

  return { type: null, category: null, ambiguousCategory: true };
}

function tryExtractSimulation(text: string): ExtractedSimulationPayload | null {
  const lower = text.toLowerCase();
  const isWhatIf =
    /\b(what if|suppose|if i|simulate|scenario|increase my|decrease my|reduce|offer a discount|hire)\b/.test(
      lower
    );
  if (!isWhatIf) return null;

  const pctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  const pct = pctMatch ? parseFloat(pctMatch[1]) : 0;

  const payload: ExtractedSimulationPayload = {
    scenarioName: text.slice(0, 70),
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

  if (/\b(price|rate|selling price)\b/.test(lower) && pct > 0) {
    payload.priceChangePct = /\b(decrease|drop|cut|lower|reduce)\b/.test(lower) ? -pct : pct;
    payload.scenarioName = `Price ${payload.priceChangePct > 0 ? "+" : ""}${payload.priceChangePct}%`;
    return payload;
  }

  if (/\b(discount|offer)\b/.test(lower) && pct > 0) {
    payload.discountPct = pct;
    payload.scenarioName = `${pct}% customer discount`;
    return payload;
  }

  if (/\b(supplier|purchase|stock cost)\b/.test(lower) && pct > 0) {
    payload.supplierCostChangePct = /\b(decrease|drop|cut|lower|reduce|save)\b/.test(lower)
      ? -pct
      : pct;
    payload.scenarioName = `Supplier cost ${
      payload.supplierCostChangePct > 0 ? "+" : ""
    }${payload.supplierCostChangePct}%`;
    return payload;
  }

  if (/\b(transport|delivery|fuel)\b/.test(lower) && pct > 0) {
    payload.transportCostChangePct = /\b(decrease|drop|cut|lower|reduce|save)\b/.test(lower)
      ? -pct
      : pct;
    payload.scenarioName = `Transport cost ${
      payload.transportCostChangePct > 0 ? "+" : ""
    }${payload.transportCostChangePct}%`;
    return payload;
  }

  if (/\b(sales|volume|customers|orders)\b/.test(lower) && pct > 0) {
    payload.salesVolumeChangePct = /\b(decrease|drop|fall|lower|reduce)\b/.test(lower)
      ? -pct
      : pct;
    payload.scenarioName = `Sales volume ${
      payload.salesVolumeChangePct > 0 ? "+" : ""
    }${payload.salesVolumeChangePct}%`;
    return payload;
  }

  const amount = extractAmount(text);
  if (/\b(hire|employee|staff|worker)\b/.test(lower)) {
    payload.monthlyStaffDelta = amount ?? 10000;
    payload.scenarioName = `Hire staff (+₹${payload.monthlyStaffDelta}/mo)`;
    return payload;
  }

  if (/\b(rent)\b/.test(lower)) {
    const delta = amount ?? 2000;
    payload.monthlyRentDelta = /\b(decrease|drop|lower|reduce)\b/.test(lower) ? -delta : delta;
    payload.scenarioName = `Rent change (${payload.monthlyRentDelta >= 0 ? "+" : ""}₹${
      payload.monthlyRentDelta
    }/mo)`;
    return payload;
  }

  return null;
}

export function processLocalMultilingualTurn(params: {
  text: string;
  selectedLanguage: string;
  storeName: string;
  currency: string;
  allTransactions: TransactionRecord[];
  analytics: AnalyticsBundle;
  leakReport: LeakDetectionReport;
}): AssistantResult {
  const { text, selectedLanguage, storeName, currency, allTransactions, leakReport } = params;
  const detectedLanguage = detectTextLanguage(text);
  const replyLanguage = selectedLanguage === "auto" ? detectedLanguage : selectedLanguage;
  const lower = text.toLowerCase();

  // 1. Check What-If Simulation intent
  const simParams = tryExtractSimulation(text);
  if (simParams) {
    const simResult = runWhatIfSimulation(allTransactions, simParams, currency);
    const diffText =
      simResult.delta.profitDiff >= 0
        ? `increase estimated 30-day profit by ${formatCurrency(simResult.delta.profitDiff, currency)}`
        : `decrease estimated 30-day profit by ${formatCurrency(
            Math.abs(simResult.delta.profitDiff),
            currency
          )}`;

    return {
      detectedLanguage,
      replyLanguage,
      intent: "WHAT_IF_SIMULATION",
      extractedSimulation: simParams,
      simulationResult: simResult,
      providerUsed: "local-multilingual-engine",
      groundedFactsUsed: [
        `Baseline revenue: ${formatCurrency(simResult.baseline.revenue, currency)}`,
        `Baseline profit: ${formatCurrency(simResult.baseline.profit, currency)}`,
      ],
      replyText: `Estimate for "${simResult.scenarioName}" (not saved to ledger): Based on your ${
        simResult.baseline.periodLabel
      } baseline of ${formatCurrency(
        simResult.baseline.profit,
        currency
      )} profit, this change would ${diffText} to ${formatCurrency(
        simResult.proposed.profit,
        currency
      )} (${simResult.proposed.margin.toFixed(1)}% margin).`,
    };
  }

  // 2. Check Financial Questions
  const isQuestion =
    /[?？]$/.test(text.trim()) ||
    /\b(how much|what was|which|am i|why|show|tell me|profit|margin|earn|earned|highest|leak|leaks|briefing|summary|kitna|enna|yentha|ethra|eshtu)\b/.test(
      lower
    );

  if (isQuestion) {
    // Check profit leaks question
    if (/\b(leak|leaks|problem|investigate|reduce|alert|alerts|waste)\b/.test(lower)) {
      if (!leakReport.hasSufficientData) {
        return {
          detectedLanguage,
          replyLanguage,
          intent: "PROFIT_LEAK_QUERY",
          providerUsed: "local-multilingual-engine",
          groundedFactsUsed: [`Analyzed transactions: ${leakReport.analyzedTransactionCount}`],
          replyText:
            leakReport.insufficientDataReason ??
            "More historical transactions are needed to detect profit leaks reliably.",
        };
      }
      if (leakReport.leaks.length === 0) {
        return {
          detectedLanguage,
          replyLanguage,
          intent: "PROFIT_LEAK_QUERY",
          providerUsed: "local-multilingual-engine",
          groundedFactsUsed: [`Analyzed transactions: ${leakReport.analyzedTransactionCount}`],
          replyText: `No sudden profit leaks were detected across ${leakReport.analyzedTransactionCount} confirmed transactions for ${storeName}. Keep recording daily expenses to monitor trends.`,
        };
      }
      const top = leakReport.leaks[0];
      return {
        detectedLanguage,
        replyLanguage,
        intent: "PROFIT_LEAK_QUERY",
        providerUsed: "local-multilingual-engine",
        groundedFactsUsed: [
          top.title,
          `Previous: ${top.previousValue}`,
          `Current: ${top.currentValue}`,
        ],
        replyText: `Top profit leak alert for ${storeName}: ${top.description} ${top.suggestedNextStep}`,
      };
    }

    // Specific time-window Q&A
    const periodPreset = /\b(today|aaj|innikki|indru|indu|eroju)\b/.test(lower)
      ? "today"
      : /\b(yesterday|kal|nethu|innale|ninne)\b/.test(lower)
      ? "yesterday"
      : /\b(this week|week|7 days)\b/.test(lower)
      ? "last7"
      : /\b(this month|month)\b/.test(lower)
      ? "thisMonth"
      : "all";

    const range = resolveDateRange(periodPreset);
    const bundle = buildAnalyticsBundle(allTransactions, range);
    const s = bundle.summary;

    if (s.transactionCount === 0) {
      return {
        detectedLanguage,
        replyLanguage,
        intent: "FINANCIAL_QUESTION",
        providerUsed: "local-multilingual-engine",
        groundedFactsUsed: [`Period: ${range.label}`, "Confirmed transactions: 0"],
        replyText: localizedMessage(replyLanguage, {
          "en-IN": `${storeName} has no confirmed transactions recorded for ${range.label.toLowerCase()} yet. Please add a sale or expense first.`,
          "hi-IN": `${storeName} के लिए ${range.label} में अभी कोई दर्ज लेन-देन नहीं है। कृपया पहले बिक्री या खर्च जोड़ें।`,
          "ta-IN": `${storeName} கணக்கில் ${range.label} காலத்தில் பதிவு செய்யப்பட்ட பரிவர்த்தனைகள் இல்லை. முதலில் விற்பனை அல்லது செலவைப் பதிவு செய்யுங்கள்.`,
          "kn-IN": `${storeName} ಗಾಗಿ ${range.label} ಅವಧಿಯಲ್ಲಿ ಯಾವುದೇ ದೃಢೀಕೃತ ವಹಿವಾಟು ದಾಖಲಾಗಿಲ್ಲ.`,
          "ml-IN": `${storeName}-നായി ${range.label} കാലയളവിൽ രേഖപ്പെടുത്തിയ ഇടപാടുകളൊന്നും ഇതുവരെ ഇല്ല.`,
          "te-IN": `${storeName} కోసం ${range.label} వ్యవధిలో ఇంకా ఎటువంటి లావాదేవీలు నమోదు కాలేదు.`,
        }),
      };
    }

    if (/\b(supplier|suppliers|vendor)\b/.test(lower)) {
      const supplierCat = bundle.expenseByCategory.find(
        (c) => c.category === "Supplier payments" || c.category === "Purchases"
      );
      const supplierPaymentsOnly = bundle.expenseByCategory.find(
        (c) => c.category === "Supplier payments"
      );
      const val = supplierPaymentsOnly?.amount ?? supplierCat?.amount ?? 0;
      return {
        detectedLanguage,
        replyLanguage,
        intent: "FINANCIAL_QUESTION",
        providerUsed: "local-multilingual-engine",
        groundedFactsUsed: [`Supplier/Purchase spend (${range.label}): ${formatCurrency(val, currency)}`],
        replyText:
          val > 0
            ? `In ${range.label.toLowerCase()}, ${storeName} recorded ${formatCurrency(
                val,
                currency
              )} in ${supplierPaymentsOnly ? "Supplier payments" : "Purchases/stock"}.`
            : `No supplier payments were recorded for ${storeName} in ${range.label.toLowerCase()}.`,
      };
    }

    if (/\b(highest|biggest|top|most)\b/.test(lower) && /\b(expense|cost|spend)\b/.test(lower)) {
      const top = bundle.expenseByCategory[0];
      return {
        detectedLanguage,
        replyLanguage,
        intent: "FINANCIAL_QUESTION",
        providerUsed: "local-multilingual-engine",
        groundedFactsUsed: top
          ? [`Top expense (${range.label}): ${top.category} = ${formatCurrency(top.amount, currency)}`]
          : [],
        replyText: top
          ? `Your highest expense category in ${range.label.toLowerCase()} is ${
              top.category
            } at ${formatCurrency(top.amount, currency)} (${top.percentageOfExpenses.toFixed(
              1
            )}% of total expenses).`
          : `No expenses have been recorded in ${range.label.toLowerCase()} yet.`,
      };
    }

    return {
      detectedLanguage,
      replyLanguage,
      intent: "FINANCIAL_QUESTION",
      providerUsed: "local-multilingual-engine",
      groundedFactsUsed: [
        `Period: ${range.label}`,
        `Revenue: ${formatCurrency(s.totalRevenue, currency)}`,
        `Expenses: ${formatCurrency(s.totalExpenses, currency)}`,
        `Estimated Net Profit: ${formatCurrency(s.estimatedNetProfit, currency)}`,
      ],
      replyText: localizedMessage(replyLanguage, {
        "en-IN": `For ${range.label.toLowerCase()}, ${storeName} recorded ${formatCurrency(
          s.totalRevenue,
          currency
        )} in revenue and ${formatCurrency(
          s.totalExpenses,
          currency
        )} in expenses across ${
          s.transactionCount
        } confirmed transactions. Estimated net profit is ${formatCurrency(
          s.estimatedNetProfit,
          currency
        )} (${s.profitMargin.toFixed(1)}% margin).`,
        "hi-IN": `${range.label} में ${storeName} की कुल बिक्री ${formatCurrency(
          s.totalRevenue,
          currency
        )} और कुल खर्च ${formatCurrency(
          s.totalExpenses,
          currency
        )} रहा। अनुमानित शुद्ध लाभ ${formatCurrency(
          s.estimatedNetProfit,
          currency
        )} (${s.profitMargin.toFixed(1)}% मार्जिन) है।`,
        "ta-IN": `${range.label} காலத்தில் ${storeName} மொத்த விற்பனை ${formatCurrency(
          s.totalRevenue,
          currency
        )}, மொத்த செலவு ${formatCurrency(
          s.totalExpenses,
          currency
        )}. கணிக்கப்பட்ட நிகர லாபம் ${formatCurrency(
          s.estimatedNetProfit,
          currency
        )} (${s.profitMargin.toFixed(1)}% லாப விகிதம்).`,
        "kn-IN": `${range.label} ಅವಧಿಯಲ್ಲಿ ${storeName} ಒಟ್ಟು ಆದಾಯ ${formatCurrency(
          s.totalRevenue,
          currency
        )} ಮತ್ತು ವೆಚ್ಚ ${formatCurrency(
          s.totalExpenses,
          currency
        )}. ಅಂದಾಜು ನಿವ್ವಳ ಲಾಭ ${formatCurrency(s.estimatedNetProfit, currency)}.`,
        "ml-IN": `${range.label} കാലയളവിൽ ${storeName} ആകെ വരുമാനം ${formatCurrency(
          s.totalRevenue,
          currency
        )}, ചെലവ് ${formatCurrency(
          s.totalExpenses,
          currency
        )}. കണക്കാക്കിയ അറ്റ ലാഭം ${formatCurrency(s.estimatedNetProfit, currency)}.`,
        "te-IN": `${range.label} వ్యవధిలో ${storeName} మొత్తం ఆదాయం ${formatCurrency(
          s.totalRevenue,
          currency
        )}, ఖర్చులు ${formatCurrency(
          s.totalExpenses,
          currency
        )}. అంచనా నికర లాభం ${formatCurrency(s.estimatedNetProfit, currency)}.`,
      }),
    };
  }

  // 3. Transaction extraction
  const amount = extractAmount(text);
  const signals = detectTransactionSignals(text);
  const txDate = extractRelativeDate(text);
  const paymentMethod = extractPaymentMethod(text);

  if (!amount && !signals.type) {
    return {
      detectedLanguage,
      replyLanguage,
      intent: "CLARIFICATION_NEEDED",
      providerUsed: "local-multilingual-engine",
      groundedFactsUsed: [],
      replyText: localizedMessage(replyLanguage, {
        "en-IN":
          "I couldn't find an amount or transaction type. Please say something like 'Today's sales were ₹5,000' or 'Paid ₹1,500 to supplier'.",
        "hi-IN":
          "मुझे राशि या लेन-देन का प्रकार नहीं मिला। कृपया बोलें जैसे 'आज ₹5,000 की बिक्री हुई' या '₹2,000 का माल खरीदा'।",
        "ta-IN":
          "தொகை அல்லது பரிவர்த்தனை வகை தெளிவாக இல்லை. 'இன்று ₹3,000 விற்பனை ஆனது' அல்லது '₹1,500 செலவு' என்று கூறவும்.",
        "kn-IN":
          "ಮೊತ್ತ ಅಥವಾ ವಹಿವಾಟಿನ ಪ್ರಕಾರ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು 'ಇಂದು ₹3,000 ಮಾರಾಟ ಮಾಡಿದ್ದೇನೆ' ಎಂದು ಹೇಳಿ.",
        "ml-IN":
          "തുകയോ ഇടപാടിന്റെ തരമോ വ്യക്തമായില്ല. 'ഇന്ന് ₹2,000 വിൽപ്പന നടത്തി' എന്നതുപോലെ പറയൂ.",
        "te-IN":
          "మొత్తం లేదా లావాదేవీ రకం స్పష్టంగా లేదు. 'ఈరోజు ₹4,000 అమ్మకాలు జరిగాయి' అని చెప్పండి.",
      }),
    };
  }

  if (!amount) {
    const clarificationQ = localizedMessage(replyLanguage, {
      "en-IN": "What was the exact amount in rupees for this transaction?",
      "hi-IN": "इस लेन-देन की सही राशि (रुपये में) कितनी थी?",
      "ta-IN": "இந்த பரிவர்த்தனையின் சரியான தொகை எவ்வளவு ரூபாய்?",
      "kn-IN": "ಈ ವಹಿವಾಟಿನ ನಿಖರವಾದ ಮೊತ್ತ ಎಷ್ಟು ರೂಪಾಯಿ?",
      "ml-IN": "ഈ ഇടപാടിന്റെ കൃത്യമായ തുക എത്ര രൂപയാണ്?",
      "te-IN": "ఈ లావాదేవీ యొక్క ఖచ్చితమైన మొత్తం ఎంత రూపాయలు?",
    });

    const extracted: ExtractedTransactionPayload = {
      amount: null,
      transactionType: signals.type,
      category: signals.category,
      description: text.trim().slice(0, 140),
      transactionDate: txDate,
      paymentMethod,
      confidence: 0.45,
      needsClarification: true,
      clarificationQuestion: clarificationQ,
    };

    return {
      detectedLanguage,
      replyLanguage,
      intent: "CLARIFICATION_NEEDED",
      extractedTransaction: extracted,
      providerUsed: "local-multilingual-engine",
      groundedFactsUsed: [],
      replyText: clarificationQ,
    };
  }

  if (!signals.type) {
    const clarificationQ = localizedMessage(replyLanguage, {
      "en-IN": `I heard ${formatCurrency(
        amount,
        currency
      )}. Was this income (a sale) or an expense?`,
      "hi-IN": `मैंने ${formatCurrency(
        amount,
        currency
      )} सुना। क्या यह बिक्री (आय) थी या खर्च?`,
      "ta-IN": `${formatCurrency(
        amount,
        currency
      )} என்பது விற்பனையா (வருமானம்) அல்லது செலவா?`,
      "kn-IN": `${formatCurrency(amount, currency)} ಮಾರಾಟವೇ (ಆದಾಯ) ಅಥವಾ ವೆಚ್ಚವೇ?`,
      "ml-IN": `${formatCurrency(amount, currency)} എന്നത് വിൽപ്പനയാണോ (വരുമാനം) അതോ ചെലവാണോ?`,
      "te-IN": `${formatCurrency(amount, currency)} అనేది అమ్మకమా (ఆదాయం) లేదా ఖర్చా?`,
    });

    const extracted: ExtractedTransactionPayload = {
      amount,
      transactionType: null,
      category: null,
      description: text.trim().slice(0, 140),
      transactionDate: txDate,
      paymentMethod,
      confidence: 0.5,
      needsClarification: true,
      clarificationQuestion: clarificationQ,
    };

    return {
      detectedLanguage,
      replyLanguage,
      intent: "CLARIFICATION_NEEDED",
      extractedTransaction: extracted,
      providerUsed: "local-multilingual-engine",
      groundedFactsUsed: [],
      replyText: clarificationQ,
    };
  }

  const resolvedCategory =
    signals.category ?? (signals.type === "INCOME" ? "Product sales" : "Other expenses");

  const formattedAmt = formatCurrency(amount, currency);
  const dateLabel = txDate === extractRelativeDate("today") ? "today's" : txDate;

  const confirmationPrompt =
    signals.type === "INCOME"
      ? `Did you record ${formattedAmt} as ${dateLabel} ${resolvedCategory.toLowerCase()}?`
      : `Did you record ${formattedAmt} as ${dateLabel} ${resolvedCategory.toLowerCase()} expense?`;

  const localizedReply = localizedMessage(replyLanguage, {
    "en-IN": `Got it! Please confirm: record ${formattedAmt} under ${resolvedCategory} (${signals.type.toLowerCase()}) for ${txDate}?`,
    "hi-IN": `समझ गया! कृपया पुष्टि करें: क्या मैं ${txDate} के लिए ${resolvedCategory} में ${formattedAmt} दर्ज करूँ?`,
    "ta-IN": `புரிந்தது! உறுதிப்படுத்தவும்: ${txDate} அன்று ${resolvedCategory} பிரிவில் ${formattedAmt} பதிவு செய்யட்டுமா?`,
    "kn-IN": `ಅರ್ಥವಾಯಿತು! ದಯವಿಟ್ಟು ದೃಢೀಕರಿಸಿ: ${txDate} ರಂದು ${resolvedCategory} ಅಡಿಯಲ್ಲಿ ${formattedAmt} ದಾಖಲಿಸಲೇ?`,
    "ml-IN": `മനസ്സിലായി! ദയവായി സ്ഥിരീകരിക്കുക: ${txDate}-ൽ ${resolvedCategory} ആയി ${formattedAmt} രേഖപ്പെടുത്തട്ടെ?`,
    "te-IN": `అర్థమైంది! దయచేసి నిర్ధారించండి: ${txDate} న ${resolvedCategory} లో ${formattedAmt} నమోదు చేయమంటారా?`,
  });

  const extracted: ExtractedTransactionPayload = {
    amount,
    transactionType: signals.type,
    category: resolvedCategory,
    description: text.trim().slice(0, 160),
    transactionDate: txDate,
    paymentMethod,
    confidence: signals.ambiguousCategory ? 0.72 : 0.92,
    needsClarification: false,
    confirmationPrompt,
  };

  return {
    detectedLanguage,
    replyLanguage,
    intent: "RECORD_TRANSACTION",
    extractedTransaction: extracted,
    providerUsed: "local-multilingual-engine",
    groundedFactsUsed: [],
    replyText: localizedReply,
  };
}
