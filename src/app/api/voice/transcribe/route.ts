import { NextResponse } from "next/server";
import { z } from "zod";
import { transcribeAudioWithProvider } from "@/lib/ai/providers";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

const transcribeSchema = z.object({
  audioBase64: z.string().min(10, "Audio payload is empty").max(15_000_000),
  mimeType: z.string().default("audio/webm"),
  language: z.string().default("auto"),
});

export async function POST(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const limit = checkRateLimit(
    `stt:${user.id}:${getClientIdentifier(req)}`,
    30,
    5 * 60 * 1000
  );
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded for speech transcription." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = transcribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid audio request" },
        { status: 400 }
      );
    }

    // Audio is processed in-memory and never persisted to disk or DB (privacy requirement).
    const result = await transcribeAudioWithProvider(parsed.data);
    if (!result.ok) {
      return NextResponse.json(result, { status: 422 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Speech transcription failed." },
      { status: 500 }
    );
  }
}
