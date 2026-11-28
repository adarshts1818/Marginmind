import { NextResponse } from "next/server";
import { z } from "zod";
import { synthesizeSpeechWithProvider } from "@/lib/ai/providers";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const ttsSchema = z.object({
  text: z.string().trim().min(1).max(1500),
  language: z.string().default("en-IN"),
});

export async function POST(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const limit = checkRateLimit(`tts:${user.id}`, 40, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded for text-to-speech." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = ttsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid TTS payload" }, { status: 400 });
    }

    const result = await synthesizeSpeechWithProvider(parsed.data);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to synthesize speech." },
      { status: 500 }
    );
  }
}
