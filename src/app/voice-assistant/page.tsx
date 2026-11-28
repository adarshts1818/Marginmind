"use client";

import React from "react";
import { AppShell } from "@/components/AppShell";
import { VoiceWorkbench } from "@/components/VoiceWorkbench";
import { Mic } from "lucide-react";

export default function VoiceAssistantPage() {
  return (
    <AppShell>
      <div className="space-y-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C4833D]">
            <Mic className="h-4 w-4" />
            Voice Assistant
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#143D2B]">
            Speak to Your Business
          </h1>
          <p className="mt-1 text-sm text-[#54625A]">
            Record sales and expenses, ask financial questions, or simulate scenarios in
            Tamil, Hindi, English, Kannada, Malayalam, Telugu, Tanglish, or Hinglish.
          </p>
        </div>
        <VoiceWorkbench mode="voice" />
      </div>
    </AppShell>
  );
}
