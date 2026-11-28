"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Edit3,
  Globe2,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { Badge, Button, Card, Input, Select } from "@/components/ui";
import { useAppContext } from "@/components/AppShell";
import {
  TransactionModal,
  EditableTransaction,
} from "@/components/TransactionModal";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  SUPPORTED_LANGUAGES,
} from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { ExtractedTransactionPayload, ProviderCapabilityStatus } from "@/lib/ai/types";

interface ConversationItem {
  id: string;
  language: string;
  userMessage: string;
  assistantResponse: string;
  intent: string;
  providerUsed: string;
  createdAt: string;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResultItem {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultItem>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceWorkbench({
  mode = "voice",
  onTransactionConfirmed,
}: {
  mode?: "voice" | "advisor";
  onTransactionConfirmed?: () => void;
}) {
  const { activeBusiness } = useAppContext();
  const [selectedLanguage, setSelectedLanguage] = useState<string>("auto");
  const [capabilities, setCapabilities] = useState<ProviderCapabilityStatus | null>(null);
  const [history, setHistory] = useState<ConversationItem[]>([]);
  const [inputText, setInputText] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastReply, setLastReply] = useState<{ text: string; language: string } | null>(
    null
  );
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [pendingTx, setPendingTx] = useState<{
    payload: ExtractedTransactionPayload;
    transcript: string;
  } | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editInitial, setEditInitial] = useState<Partial<EditableTransaction> | null>(
    null
  );
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeBusiness?.preferredLanguage) {
      setSelectedLanguage(activeBusiness.preferredLanguage);
    }
  }, [activeBusiness?.preferredLanguage]);

  const loadCapabilitiesAndHistory = useCallback(async () => {
    if (!activeBusiness) return;
    const [capRes, histRes] = await Promise.all([
      fetch("/api/voice/capabilities"),
      fetch(`/api/voice/assistant?businessId=${encodeURIComponent(activeBusiness.id)}`),
    ]);
    if (capRes.ok) {
      setCapabilities(await capRes.json());
    }
    if (histRes.ok) {
      const d = await histRes.json();
      setHistory(d.conversations ?? []);
      const last = (d.conversations ?? []).slice(-1)[0];
      if (last) {
        setLastReply({ text: last.assistantResponse, language: last.language });
      }
    }
  }, [activeBusiness]);

  useEffect(() => {
    loadCapabilitiesAndHistory();
  }, [loadCapabilitiesAndHistory]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, pendingTx]);

  const stopSpeaking = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakResponse = async (text: string, langCode: string) => {
    stopSpeaking();
    const targetLang = langCode === "auto" ? "en-IN" : langCode;
    setSpeechNotice(null);

    try {
      const res = await fetch("/api/voice/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language: targetLang }),
      });
      const data = await res.json();

      if (data.ok && data.audioBase64) {
        const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
        audioElementRef.current = audio;
        setIsSpeaking(true);
        audio.onended = () => setIsSpeaking(false);
        audio.onerror = () => setIsSpeaking(false);
        await audio.play();
        return;
      }

      // Honest browser voice check: never silently substitute English for regional Indian languages!
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const voices = window.speechSynthesis.getVoices();
        const langPrefix = targetLang.split("-")[0].toLowerCase();
        const matchingVoice = voices.find(
          (v) =>
            v.lang.toLowerCase() === targetLang.toLowerCase() ||
            v.lang.toLowerCase().startsWith(`${langPrefix}-`) ||
            v.lang.toLowerCase() === langPrefix
        );

        if (!matchingVoice) {
          setSpeechNotice(
            `No native ${targetLang} voice is installed in this browser, and cloud TTS is not configured yet. Displaying text response instead of falling back to English.`
          );
          return;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = matchingVoice;
        utterance.lang = matchingVoice.lang;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } else {
        setSpeechNotice("Speech synthesis is unavailable in this browser.");
      }
    } catch {
      setIsSpeaking(false);
    }
  };

  const submitMessage = async (messageText: string) => {
    if (!activeBusiness || !messageText.trim()) return;
    setIsProcessing(true);
    setConfirmMessage(null);
    setSpeechNotice(null);

    try {
      const res = await fetch("/api/voice/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: activeBusiness.id,
          message: messageText.trim(),
          language: selectedLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSpeechNotice(data.error || "Unable to process request.");
        return;
      }

      const result = data.result;
      setHistory((prev) => [
        ...prev,
        {
          id: data.conversationId || String(Date.now()),
          language: result.replyLanguage,
          userMessage: messageText.trim(),
          assistantResponse: result.replyText,
          intent: result.intent,
          providerUsed: result.providerUsed,
          createdAt: new Date().toISOString(),
        },
      ]);

      setLastReply({ text: result.replyText, language: result.replyLanguage });

      if (
        result.intent === "RECORD_TRANSACTION" &&
        result.extractedTransaction &&
        !result.extractedTransaction.needsClarification
      ) {
        setPendingTx({
          payload: result.extractedTransaction,
          transcript: messageText.trim(),
        });
      } else {
        setPendingTx(null);
      }

      if (activeBusiness.voiceAutoSpeak) {
        await speakResponse(result.replyText, result.replyLanguage);
      }
    } catch {
      setSpeechNotice("Network error while contacting the voice assistant.");
    } finally {
      setIsProcessing(false);
      setInputText("");
      setLiveTranscript("");
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
  };

  const startListening = async () => {
    if (isListening) {
      stopListening();
      return;
    }
    setSpeechNotice(null);
    setLiveTranscript("");

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setSpeechNotice(
        "Microphone access is not supported in this browser. Please type your message below."
      );
      return;
    }

    // Mode 1: Cloud STT configured (Sarvam / Gemini / Google Cloud) -> Record audio securely & transcribe via server
    if (capabilities?.cloudSttConfigured) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };

        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          if (blob.size < 200) return;

          setIsProcessing(true);
          try {
            const buffer = await blob.arrayBuffer();
            const base64 = btoa(
              new Uint8Array(buffer).reduce(
                (acc, byte) => acc + String.fromCharCode(byte),
                ""
              )
            );
            const sttRes = await fetch("/api/voice/transcribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: blob.type || "audio/webm",
                language: selectedLanguage,
              }),
            });
            const sttData = await sttRes.json();
            if (!sttRes.ok || !sttData.transcript) {
              setSpeechNotice(
                sttData.error ||
                  "Could not clearly transcribe the audio. Please try again or type below."
              );
              setIsProcessing(false);
              return;
            }
            setLiveTranscript(sttData.transcript);
            await submitMessage(sttData.transcript);
          } catch {
            setSpeechNotice("Audio transcription failed. Please use text input below.");
            setIsProcessing(false);
          }
        };

        recorder.start();
        setIsListening(true);
      } catch {
        setSpeechNotice(
          "Microphone permission was denied or unavailable. Use the text input below as a fallback."
        );
      }
      return;
    }

    // Mode 2: No cloud STT key configured -> Check browser SpeechRecognition with strict honest warnings
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechNotice(
        "No cloud speech provider API key is configured and this browser does not support Web Speech recognition. Please configure SARVAM_API_KEY or GEMINI_API_KEY in .env, or type in any language below."
      );
      return;
    }

    if (selectedLanguage !== "en-IN" && selectedLanguage !== "auto") {
      setSpeechNotice(
        `Browser Web Speech support for ${selectedLanguage} varies by OS/browser. For reliable regional recognition across Tamil, Hindi, Kannada, Malayalam & Telugu, configure SARVAM_API_KEY or GEMINI_API_KEY in .env, or type below.`
      );
    }

    try {
      // Request mic permission explicitly first so permission errors are surfaced clearly
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());

      const recognition = new SpeechRec();
      recognition.lang = selectedLanguage === "auto" ? "en-IN" : selectedLanguage;
      recognition.interimResults = true;
      recognition.continuous = false;

      let finalText = "";
      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalText += transcript + " ";
          } else {
            interim += transcript;
          }
        }
        setLiveTranscript((finalText + interim).trim());
      };

      recognition.onerror = (ev) => {
        setIsListening(false);
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setSpeechNotice(
            "Microphone permission denied. You can continue using text input below."
          );
        } else if (ev.error === "language-not-supported") {
          setSpeechNotice(
            `This browser does not support ${recognition.lang} speech recognition. Configure SARVAM_API_KEY or GEMINI_API_KEY in .env, or type in ${recognition.lang} below.`
          );
        } else {
          setSpeechNotice(
            `Voice capture stopped (${ev.error}). You can try again or type your message.`
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        const textToSubmit = finalText.trim();
        if (textToSubmit) {
          submitMessage(textToSubmit);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setSpeechNotice(
        "Microphone permission denied or microphone not found. Please type your message below."
      );
    }
  };

  const confirmPendingTransaction = async (allowDuplicate = false) => {
    if (!activeBusiness || !pendingTx) return;
    const p = pendingTx.payload;
    if (!p.amount || !p.transactionType || !p.category) return;

    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: activeBusiness.id,
        amount: p.amount,
        transactionType: p.transactionType,
        category: p.category,
        description: p.description,
        transactionDate: p.transactionDate,
        paymentMethod: p.paymentMethod,
        source: "VOICE",
        confirmationStatus: "CONFIRMED",
        voiceTranscript: pendingTx.transcript,
        allowDuplicate,
      }),
    });

    const data = await res.json();
    if (res.status === 409 && data.duplicateWarning) {
      if (
        window.confirm(
          "A matching transaction was recorded in the last 2 minutes. Confirm saving another identical entry?"
        )
      ) {
        await confirmPendingTransaction(true);
      }
      return;
    }

    if (!res.ok) {
      setSpeechNotice(data.error || "Could not save transaction.");
      return;
    }

    setConfirmMessage(
      `Saved ${formatCurrency(p.amount, activeBusiness.currency)} under ${p.category}.`
    );
    setPendingTx(null);
    onTransactionConfirmed?.();
  };

  const clearHistory = async () => {
    if (!activeBusiness) return;
    await fetch(
      `/api/voice/assistant?businessId=${encodeURIComponent(activeBusiness.id)}`,
      { method: "DELETE" }
    );
    setHistory([]);
    setLastReply(null);
  };

  const samplePrompts =
    mode === "advisor"
      ? [
          "How much did I earn this week?",
          "What was my highest expense?",
          "How much did I pay my suppliers?",
          "Am I making a profit this month?",
          "What should I investigate to reduce expenses?",
        ]
      : [
          "Innikki 5000 rupees sales aachu.",
          "Aaj 2000 rupaye ka maal kharida.",
          "I paid ₹1,500 to my supplier today.",
          "ಇಂದು ನಾನು ₹3,000 ಮಾರಾಟ ಮಾಡಿದ್ದೇನೆ.",
          "ഇന്ന് ₹2,000 വിൽപ്പന നടത്തി.",
          "ఈరోజు ₹4,000 అమ్మకాలు జరిగాయి.",
          "आज मेरी दुकान में ₹5,000 की बिक्री हुई।",
          "இன்று கடையில் ₹3,000 விற்பனை ஆனது.",
        ];

  return (
    <div className="space-y-5">
      {/* Provider Capability & Language Bar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7EFEA] text-[#143D2B]">
              <Globe2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#143D2B]">
                Voice &amp; AI Language
              </p>
              <p className="text-xs text-[#54625A]">
                Engine:{" "}
                <span className="font-medium text-[#1C2420]">
                  {capabilities?.llmProvider ?? "loading..."}
                </span>{" "}
                · STT:{" "}
                <span className="font-medium text-[#1C2420]">
                  {capabilities?.cloudSttConfigured
                    ? capabilities.sttProvider
                    : "Browser / Text Fallback"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              aria-label="Select assistant language"
              className="w-full sm:w-64"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </Select>

            {isSpeaking && (
              <Button variant="danger" size="sm" onClick={stopSpeaking}>
                <Square className="h-3.5 w-3.5" />
                Stop Speaking
              </Button>
            )}

            {lastReply && !isSpeaking && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => speakResponse(lastReply.text, lastReply.language)}
              >
                <Volume2 className="h-3.5 w-3.5" />
                Repeat
              </Button>
            )}

            {history.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearHistory}>
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>
        </div>

        {capabilities && !capabilities.cloudSttConfigured && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#E8CFAF] bg-[#F7ECDF]/55 px-3.5 py-2.5 text-xs text-[#7D4B16]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{capabilities.setupHint}</span>
          </div>
        )}
      </Card>

      {/* Pending Transaction Confirmation Card */}
      {pendingTx && (
        <Card className="border-2 border-[#C4833D] bg-[#F7ECDF]/55 p-5 shadow-md">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge tone="copper">Confirmation Required Before Saving</Badge>
              <h3 className="mt-2 font-display text-lg font-bold text-[#143D2B]">
                {pendingTx.payload.confirmationPrompt ||
                  `Did you record ${formatCurrency(
                    pendingTx.payload.amount ?? 0,
                    activeBusiness?.currency
                  )} as ${pendingTx.payload.category}?`}
              </h3>
              <p className="mt-1 text-xs text-[#54625A]">
                Type: <strong>{pendingTx.payload.transactionType}</strong> · Category:{" "}
                <strong>{pendingTx.payload.category}</strong> · Date:{" "}
                <strong>{pendingTx.payload.transactionDate}</strong> · Payment:{" "}
                <strong>{pendingTx.payload.paymentMethod}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                onClick={() => confirmPendingTransaction(false)}
              >
                <Check className="h-4 w-4" />
                Confirm
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setEditInitial({
                    amount: pendingTx.payload.amount ?? "",
                    transactionType: pendingTx.payload.transactionType ?? "INCOME",
                    category:
                      pendingTx.payload.category ??
                      (pendingTx.payload.transactionType === "EXPENSE"
                        ? EXPENSE_CATEGORIES[0]
                        : INCOME_CATEGORIES[0]),
                    description: pendingTx.payload.description,
                    transactionDate: pendingTx.payload.transactionDate,
                    paymentMethod: pendingTx.payload.paymentMethod,
                    source: "VOICE",
                    voiceTranscript: pendingTx.transcript,
                  });
                  setEditModalOpen(true);
                }}
              >
                <Edit3 className="h-4 w-4" />
                Edit
              </Button>
              <Button variant="ghost" onClick={() => setPendingTx(null)}>
                <X className="h-4 w-4" />
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      )}

      {confirmMessage && (
        <div className="rounded-xl border border-[#C9DBCF] bg-[#E7EFEA] px-4 py-3 text-sm font-medium text-[#143D2B]">
          {confirmMessage}
        </div>
      )}

      {speechNotice && (
        <div className="rounded-xl border border-[#E8CFAF] bg-[#F7ECDF] px-4 py-3 text-xs font-medium text-[#7D4B16]">
          {speechNotice}
        </div>
      )}

      {/* Conversation History */}
      <Card className="flex h-[380px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {history.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E7EFEA] text-[#143D2B]">
                <Mic className="h-7 w-7 text-[#C4833D]" />
              </div>
              <p className="mt-3 font-display text-lg font-bold text-[#143D2B]">
                {mode === "advisor"
                  ? "Ask MarginMind Anything About Your Profits"
                  : "Speak or Type a Transaction or Question"}
              </p>
              <p className="mt-1 max-w-md text-xs text-[#54625A]">
                Try any of the quick sample phrases below in Tamil, Hindi, English,
                Kannada, Malayalam, Telugu, Tanglish, or Hinglish.
              </p>
            </div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="space-y-2.5">
                <div className="flex justify-end">
                  <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[#143D2B] px-4 py-2.5 text-sm text-white shadow-sm">
                    <p>{item.userMessage}</p>
                    <p className="mt-1 text-[10px] text-white/70">{item.language}</p>
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-[#E4DFD5] bg-[#FAF7F2] px-4 py-3 text-sm text-[#1C2420]">
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <Badge tone="sage">{item.intent.replace(/_/g, " ")}</Badge>
                      <button
                        type="button"
                        onClick={() =>
                          speakResponse(item.assistantResponse, item.language)
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#143D2B] hover:underline cursor-pointer"
                      >
                        <Volume2 className="h-3 w-3" />
                        Speak
                      </button>
                    </div>
                    <p className="leading-relaxed">{item.assistantResponse}</p>
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Live Listening & Text Input Bar */}
        <div className="border-t border-[#EFEAE0] bg-[#FAF7F2] p-4">
          {(isListening || liveTranscript) && (
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-[#C9DBCF] bg-white px-3.5 py-2 text-xs text-[#143D2B]">
              {isListening && (
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#B83B3B]" />
              )}
              <span className="font-medium">
                {liveTranscript || "Listening... speak naturally in your selected language"}
              </span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitMessage(inputText);
            }}
            className="flex items-center gap-2.5"
          >
            <div className="relative">
              {isListening && (
                <span className="animate-pulse-ring absolute inset-0 rounded-2xl bg-[#B83B3B]/40" />
              )}
              <Button
                type="button"
                variant={isListening ? "danger" : "copper"}
                onClick={startListening}
                aria-label={isListening ? "Stop microphone" : "Start microphone"}
                className="relative h-11 w-11 rounded-2xl p-0"
              >
                {isListening ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </Button>
            </div>

            <Input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type or speak (e.g., Innikki 5000 rupees sales aachu)..."
              disabled={isProcessing}
            />

            <Button type="submit" disabled={isProcessing || !inputText.trim()} className="h-11 px-4">
              {isProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        </div>
      </Card>

      {/* Quick Multilingual Test & Example Chips */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#54625A]">
          Quick Try Examples (Click to Test)
        </p>
        <div className="flex flex-wrap gap-2">
          {samplePrompts.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => submitMessage(sample)}
              disabled={isProcessing}
              className="rounded-xl border border-[#DFD8CA] bg-white px-3 py-1.5 text-xs font-medium text-[#1C2420] transition hover:border-[#143D2B] hover:bg-[#E7EFEA]/60 cursor-pointer"
            >
              {sample}
            </button>
          ))}
          {lastReply && (
            <button
              type="button"
              onClick={() => speakResponse(lastReply.text, lastReply.language)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#C9DBCF] bg-[#E7EFEA] px-3 py-1.5 text-xs font-semibold text-[#143D2B] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Replay Last Answer
            </button>
          )}
        </div>
      </div>

      {activeBusiness && (
        <TransactionModal
          open={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          businessId={activeBusiness.id}
          initial={editInitial}
          onSaved={() => {
            setPendingTx(null);
            setConfirmMessage("Edited voice transaction saved to ledger.");
            onTransactionConfirmed?.();
          }}
        />
      )}
    </div>
  );
}
