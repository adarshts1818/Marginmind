import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, SUPPORTED_LANGUAGES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { AnalyticsBundle, TransactionRecord } from "@/lib/finance/calculator";
import { LeakDetectionReport } from "@/lib/finance/leak-detector";
import { processLocalMultilingualTurn } from "@/lib/ai/multilingual-nlu";
import { AssistantResult, ProviderCapabilityStatus } from "@/lib/ai/types";

export function getVoiceAndAiCapabilities(): ProviderCapabilityStatus {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasSarvam = Boolean(process.env.SARVAM_API_KEY?.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim());
  const hasGoogleCloud = Boolean(process.env.GOOGLE_CLOUD_API_KEY?.trim());
  const hasAzure = Boolean(process.env.AZURE_SPEECH_KEY?.trim());

  const llmPref = process.env.LLM_PROVIDER || "auto";
  const sttPref = process.env.STT_PROVIDER || "auto";
  const ttsPref = process.env.TTS_PROVIDER || "auto";

  const activeLlm =
    llmPref !== "auto"
      ? llmPref
      : hasGemini
      ? "gemini"
      : hasOpenAI
      ? "openai"
      : hasSarvam
      ? "sarvam"
      : "local-multilingual-engine";

  const activeStt =
    sttPref !== "auto"
      ? sttPref
      : hasSarvam
      ? "sarvam"
      : hasGemini
      ? "gemini"
      : hasGoogleCloud
      ? "google-cloud"
      : hasAzure
      ? "azure"
      : "unconfigured";

  const activeTts =
    ttsPref !== "auto"
      ? ttsPref
      : hasSarvam
      ? "sarvam"
      : hasGoogleCloud
      ? "google-cloud"
      : hasAzure
      ? "azure"
      : "browser-verified";

  const cloudSttConfigured = activeStt !== "unconfigured" && activeStt !== "none";
  const cloudTtsConfigured = activeTts !== "browser-verified";
  const cloudLlmConfigured = activeLlm !== "local-multilingual-engine" && activeLlm !== "local";

  const supportedLanguages = SUPPORTED_LANGUAGES.map((lang) => ({
    code: lang.code,
    name: lang.name,
    nativeName: lang.nativeName,
    cloudSttSupported: cloudSttConfigured,
    cloudTtsSupported: cloudTtsConfigured,
  }));

  const missingParts: string[] = [];
  if (!cloudSttConfigured) {
    missingParts.push("SARVAM_API_KEY, GEMINI_API_KEY, GOOGLE_CLOUD_API_KEY, or AZURE_SPEECH_KEY for server-side regional STT");
  }
  if (!cloudTtsConfigured) {
    missingParts.push("SARVAM_API_KEY, GOOGLE_CLOUD_API_KEY, or AZURE_SPEECH_KEY for guaranteed Indian-language voice synthesis");
  }

  return {
    llmProvider: activeLlm,
    sttProvider: activeStt,
    ttsProvider: activeTts,
    cloudSttConfigured,
    cloudTtsConfigured,
    cloudLlmConfigured,
    supportedLanguages,
    setupHint:
      missingParts.length === 0
        ? "All cloud AI and speech providers are configured."
        : `Running with local multilingual financial engine. Configure ${missingParts.join(
            " and "
          )} in .env for full cloud audio recognition and neural voices.`,
  };
}

export async function transcribeAudioWithProvider(params: {
  audioBase64: string;
  mimeType: string;
  language: string;
}): Promise<{
  ok: boolean;
  transcript?: string;
  detectedLanguage?: string;
  providerUsed: string;
  error?: string;
}> {
  const { audioBase64, mimeType, language } = params;
  const caps = getVoiceAndAiCapabilities();

  if (!caps.cloudSttConfigured) {
    return {
      ok: false,
      providerUsed: "unconfigured",
      error:
        "No cloud Speech-to-Text provider API key is configured on the server. Add GEMINI_API_KEY, SARVAM_API_KEY, GOOGLE_CLOUD_API_KEY, or AZURE_SPEECH_KEY in .env, or use browser speech (where supported) / text input.",
    };
  }

  // 1. Sarvam AI Speech-to-Text (Saarika / Saaras)
  if (caps.sttProvider === "sarvam" && process.env.SARVAM_API_KEY) {
    try {
      const buffer = Buffer.from(audioBase64, "base64");
      const formData = new FormData();
      const ext = mimeType.includes("wav") ? "wav" : mimeType.includes("mp4") ? "m4a" : "webm";
      formData.append("file", new Blob([buffer], { type: mimeType }), `audio.${ext}`);
      formData.append("model", "saarika:v2.5");
      if (language !== "auto") {
        formData.append("language_code", language);
      }

      const res = await fetch("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        headers: {
          "api-subscription-key": process.env.SARVAM_API_KEY,
        },
        body: formData,
      });

      if (!res.ok) {
        const msg = await res.text();
        return { ok: false, providerUsed: "sarvam", error: `Sarvam STT error: ${msg}` };
      }

      const data = (await res.json()) as { transcript?: string; language_code?: string };
      return {
        ok: true,
        transcript: data.transcript ?? "",
        detectedLanguage: data.language_code ?? language,
        providerUsed: "sarvam",
      };
    } catch (err) {
      return {
        ok: false,
        providerUsed: "sarvam",
        error: err instanceof Error ? err.message : "Sarvam STT request failed",
      };
    }
  }

  // 2. Google Gemini Multimodal Audio Transcription
  if (caps.sttProvider === "gemini" && process.env.GEMINI_API_KEY) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
      const targetLangInstruction =
        language === "auto"
          ? "Detect whether the audio is Tamil, Hindi, English, Kannada, Malayalam, Telugu, or code-mixed (like Tanglish/Hinglish)."
          : `The speaker selected ${language}. Transcribe accurately in the original spoken language/script (including code-mixed terms and numbers).`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${targetLangInstruction} Return ONLY valid JSON: {"transcript":"...","detectedLanguage":"ta-IN|hi-IN|en-IN|kn-IN|ml-IN|te-IN"}. Preserve exact numbers and currency amounts.`,
                  },
                  {
                    inlineData: {
                      mimeType: mimeType || "audio/webm",
                      data: audioBase64,
                    },
                  },
                ],
              },
            ],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );

      if (!res.ok) {
        const msg = await res.text();
        return { ok: false, providerUsed: "gemini", error: `Gemini audio error: ${msg}` };
      }

      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
      const parsed = JSON.parse(rawText) as {
        transcript?: string;
        detectedLanguage?: string;
      };
      return {
        ok: true,
        transcript: parsed.transcript ?? "",
        detectedLanguage: parsed.detectedLanguage ?? language,
        providerUsed: "gemini",
      };
    } catch (err) {
      return {
        ok: false,
        providerUsed: "gemini",
        error: err instanceof Error ? err.message : "Gemini STT request failed",
      };
    }
  }

  // 3. Google Cloud Speech-to-Text REST
  if (caps.sttProvider === "google-cloud" && process.env.GOOGLE_CLOUD_API_KEY) {
    try {
      const primaryLang = language === "auto" ? "en-IN" : language;
      const altLangs = ["ta-IN", "hi-IN", "kn-IN", "ml-IN", "te-IN", "en-IN"].filter(
        (l) => l !== primaryLang
      );
      const res = await fetch(
        `https://speech.googleapis.com/v1/speech:recognize?key=${process.env.GOOGLE_CLOUD_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            config: {
              languageCode: primaryLang,
              alternativeLanguageCodes: language === "auto" ? altLangs.slice(0, 3) : undefined,
              enableAutomaticPunctuation: true,
            },
            audio: { content: audioBase64 },
          }),
        }
      );
      if (!res.ok) {
        return { ok: false, providerUsed: "google-cloud", error: await res.text() };
      }
      const data = (await res.json()) as {
        results?: Array<{ alternatives?: Array<{ transcript?: string }>; languageCode?: string }>;
      };
      const transcript =
        data.results?.map((r) => r.alternatives?.[0]?.transcript ?? "").join(" ").trim() ?? "";
      return {
        ok: true,
        transcript,
        detectedLanguage: data.results?.[0]?.languageCode ?? primaryLang,
        providerUsed: "google-cloud",
      };
    } catch (err) {
      return {
        ok: false,
        providerUsed: "google-cloud",
        error: err instanceof Error ? err.message : "Google Cloud STT failed",
      };
    }
  }

  return {
    ok: false,
    providerUsed: caps.sttProvider,
    error: `Configured STT provider "${caps.sttProvider}" is missing required credentials.`,
  };
}

export async function synthesizeSpeechWithProvider(params: {
  text: string;
  language: string;
}): Promise<{
  ok: boolean;
  audioBase64?: string;
  mimeType?: string;
  providerUsed: string;
  fallbackToBrowserCheck?: boolean;
  error?: string;
}> {
  const { text, language } = params;
  const targetLang = language === "auto" ? "en-IN" : language;
  const caps = getVoiceAndAiCapabilities();

  if (!caps.cloudTtsConfigured) {
    return {
      ok: false,
      providerUsed: "browser-verified",
      fallbackToBrowserCheck: true,
      error: "No cloud TTS provider key configured; browser voice verification will be checked.",
    };
  }

  if (caps.ttsProvider === "sarvam" && process.env.SARVAM_API_KEY) {
    try {
      const res = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": process.env.SARVAM_API_KEY,
        },
        body: JSON.stringify({
          inputs: [text.slice(0, 500)],
          target_language_code: targetLang,
          speaker: "anushka",
          model: "bulbul:v2",
        }),
      });
      if (!res.ok) {
        return { ok: false, providerUsed: "sarvam", error: await res.text() };
      }
      const data = (await res.json()) as { audios?: string[] };
      if (!data.audios?.[0]) {
        return { ok: false, providerUsed: "sarvam", error: "Empty audio response from Sarvam TTS" };
      }
      return {
        ok: true,
        audioBase64: data.audios[0],
        mimeType: "audio/wav",
        providerUsed: "sarvam",
      };
    } catch (err) {
      return {
        ok: false,
        providerUsed: "sarvam",
        error: err instanceof Error ? err.message : "Sarvam TTS failed",
      };
    }
  }

  if (caps.ttsProvider === "google-cloud" && process.env.GOOGLE_CLOUD_API_KEY) {
    try {
      const res = await fetch(
        `https://texttospeech.googleapis.com/v1/text:synthesize?key=${process.env.GOOGLE_CLOUD_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            input: { text: text.slice(0, 1000) },
            voice: { languageCode: targetLang, ssmlGender: "FEMALE" },
            audioConfig: { audioEncoding: "MP3" },
          }),
        }
      );
      if (!res.ok) {
        return { ok: false, providerUsed: "google-cloud", error: await res.text() };
      }
      const data = (await res.json()) as { audioContent?: string };
      return {
        ok: true,
        audioBase64: data.audioContent,
        mimeType: "audio/mp3",
        providerUsed: "google-cloud",
      };
    } catch (err) {
      return {
        ok: false,
        providerUsed: "google-cloud",
        error: err instanceof Error ? err.message : "Google Cloud TTS failed",
      };
    }
  }

  return {
    ok: false,
    providerUsed: caps.ttsProvider,
    fallbackToBrowserCheck: true,
    error: `TTS provider "${caps.ttsProvider}" is missing credentials.`,
  };
}

export async function runConversationalAi(params: {
  userMessage: string;
  selectedLanguage: string;
  storeName: string;
  currency: string;
  allTransactions: TransactionRecord[];
  analytics: AnalyticsBundle;
  leakReport: LeakDetectionReport;
}): Promise<AssistantResult> {
  // Always compute deterministic NLU + verified database summary first
  const localResult = processLocalMultilingualTurn({
    text: params.userMessage,
    selectedLanguage: params.selectedLanguage,
    storeName: params.storeName,
    currency: params.currency,
    allTransactions: params.allTransactions,
    analytics: params.analytics,
    leakReport: params.leakReport,
  });

  const caps = getVoiceAndAiCapabilities();
  if (!caps.cloudLlmConfigured) {
    return localResult;
  }

  // Grounded context for cloud LLM (strictly deterministic numbers, never invented)
  const s = params.analytics.summary;
  const groundedContext = {
    storeName: params.storeName,
    currency: params.currency,
    verifiedTotalsAllTime: {
      revenue: formatCurrency(s.totalRevenue, params.currency),
      expenses: formatCurrency(s.totalExpenses, params.currency),
      estimatedNetProfit: formatCurrency(s.estimatedNetProfit, params.currency),
      profitMarginPercent: s.profitMargin,
      confirmedTransactionCount: s.transactionCount,
    },
    expenseByCategory: params.analytics.expenseByCategory.slice(0, 8),
    activeLeaks: params.leakReport.leaks.slice(0, 5),
    allowedIncomeCategories: INCOME_CATEGORIES,
    allowedExpenseCategories: EXPENSE_CATEGORIES,
    deterministicExtraction: localResult.extractedTransaction ?? null,
    deterministicReplySuggestion: localResult.replyText,
  };

  if (caps.llmProvider === "gemini" && process.env.GEMINI_API_KEY) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
      const systemPrompt = `You are MarginMind, a voice-powered business profit detective for small shopkeepers in India.
CRITICAL RULES:
1. NEVER invent or extrapolate financial numbers. Cite ONLY numbers from the verified JSON below.
2. If recording a transaction, preserve exact amounts and ask for confirmation or clarification if type/amount/category is ambiguous.
3. Reply naturally in the requested language (${
        params.selectedLanguage === "auto" ? localResult.detectedLanguage : params.selectedLanguage
      }) using simple non-accounting language.
4. Return ONLY JSON: {"replyText":"...","intent":"${localResult.intent}"}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${systemPrompt}\n\nVERIFIED BUSINESS DATA:\n${JSON.stringify(
                      groundedContext
                    )}\n\nUSER MESSAGE:\n${params.userMessage}`,
                  },
                ],
              },
            ],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
          }),
        }
      );

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw) as { replyText?: string };
          if (parsed.replyText) {
            return {
              ...localResult,
              replyText: parsed.replyText,
              providerUsed: `gemini (${model})`,
            };
          }
        }
      }
    } catch {
      // Fall back safely to deterministic local engine
    }
  }

  if (caps.llmProvider === "openai" && process.env.OPENAI_API_KEY) {
    try {
      const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `You are MarginMind, a voice financial assistant. Never invent numbers; only cite numbers from verified data. Reply in ${
                params.selectedLanguage === "auto"
                  ? localResult.detectedLanguage
                  : params.selectedLanguage
              }. Output JSON {"replyText":"..."}.`,
            },
            {
              role: "user",
              content: `VERIFIED DATA: ${JSON.stringify(groundedContext)}\nUSER: ${params.userMessage}`,
            },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const raw = data.choices?.[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw) as { replyText?: string };
          if (parsed.replyText) {
            return {
              ...localResult,
              replyText: parsed.replyText,
              providerUsed: `openai (${model})`,
            };
          }
        }
      }
    } catch {
      // Fallback to local engine
    }
  }

  return localResult;
}
