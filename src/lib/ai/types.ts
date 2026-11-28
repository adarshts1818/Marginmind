import { SimulationResult } from "@/lib/finance/simulator";

export type VoiceIntent =
  | "RECORD_TRANSACTION"
  | "FINANCIAL_QUESTION"
  | "WHAT_IF_SIMULATION"
  | "PROFIT_LEAK_QUERY"
  | "BRIEFING_REQUEST"
  | "CLARIFICATION_NEEDED"
  | "GENERAL_GREETING";

export interface ExtractedTransactionPayload {
  amount: number | null;
  transactionType: "INCOME" | "EXPENSE" | null;
  category: string | null;
  description: string;
  transactionDate: string; // YYYY-MM-DD
  paymentMethod: "CASH" | "UPI" | "BANK_TRANSFER" | "CARD" | "CREDIT" | "OTHER";
  confidence: number;
  needsClarification: boolean;
  clarificationQuestion?: string;
  confirmationPrompt?: string;
}

export interface ExtractedSimulationPayload {
  scenarioName: string;
  priceChangePct: number;
  salesVolumeChangePct: number;
  supplierCostChangePct: number;
  transportCostChangePct: number;
  discountPct: number;
  monthlyRentDelta: number;
  monthlyStaffDelta: number;
  otherExpenseDelta: number;
  periodDays: number;
}

export interface AssistantResult {
  detectedLanguage: string;
  replyLanguage: string;
  intent: VoiceIntent;
  replyText: string;
  extractedTransaction?: ExtractedTransactionPayload;
  extractedSimulation?: ExtractedSimulationPayload;
  simulationResult?: SimulationResult;
  providerUsed: string;
  groundedFactsUsed: string[];
}

export interface ProviderCapabilityStatus {
  llmProvider: string;
  sttProvider: string;
  ttsProvider: string;
  cloudSttConfigured: boolean;
  cloudTtsConfigured: boolean;
  cloudLlmConfigured: boolean;
  supportedLanguages: Array<{
    code: string;
    name: string;
    nativeName: string;
    cloudSttSupported: boolean;
    cloudTtsSupported: boolean;
  }>;
  setupHint: string;
}
