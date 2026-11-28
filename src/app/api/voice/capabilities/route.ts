import { NextResponse } from "next/server";
import { getVoiceAndAiCapabilities } from "@/lib/ai/providers";

export async function GET() {
  const capabilities = getVoiceAndAiCapabilities();
  return NextResponse.json(capabilities);
}
