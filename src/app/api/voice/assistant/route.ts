import { NextResponse } from "next/server";
import { z } from "zod";
import { runConversationalAi } from "@/lib/ai/providers";
import { requireAuth, requireBusinessAccess } from "@/lib/auth";
import { buildAnalyticsBundle } from "@/lib/finance/calculator";
import { detectProfitLeaks } from "@/lib/finance/leak-detector";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const assistantSchema = z.object({
  businessId: z.string().optional(),
  message: z.string().trim().min(1, "Message is required").max(1000),
  language: z.string().default("auto"),
});

export async function GET(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const access = await requireBusinessAccess(user.id, businessId);
  if (access.error || !access.business) return access.error!;

  const history = await prisma.voiceConversation.findMany({
    where: {
      businessId: access.business.id,
      userId: user.id,
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return NextResponse.json({
    conversations: history.reverse().map((c) => ({
      ...c,
      extractedPayload: c.extractedPayload ? JSON.parse(c.extractedPayload) : null,
    })),
  });
}

export async function POST(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const limit = checkRateLimit(`assistant:${user.id}`, 60, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many assistant requests. Please slow down briefly." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = assistantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    const access = await requireBusinessAccess(user.id, parsed.data.businessId);
    if (access.error || !access.business) return access.error!;

    const transactions = await prisma.transaction.findMany({
      where: { businessId: access.business.id },
      orderBy: { transactionDate: "asc" },
    });

    const analytics = buildAnalyticsBundle(transactions);
    const leakReport = detectProfitLeaks(transactions, access.business.currency);

    const result = await runConversationalAi({
      userMessage: parsed.data.message,
      selectedLanguage: parsed.data.language || access.business.preferredLanguage,
      storeName: access.business.storeName,
      currency: access.business.currency,
      allTransactions: transactions,
      analytics,
      leakReport,
    });

    const saved = await prisma.voiceConversation.create({
      data: {
        businessId: access.business.id,
        userId: user.id,
        language: result.replyLanguage,
        userMessage: parsed.data.message,
        assistantResponse: result.replyText,
        intent: result.intent,
        extractedPayload: result.extractedTransaction
          ? JSON.stringify(result.extractedTransaction)
          : result.simulationResult
          ? JSON.stringify({ simulation: result.simulationResult })
          : null,
        providerUsed: result.providerUsed,
      },
    });

    return NextResponse.json({
      conversationId: saved.id,
      result,
    });
  } catch {
    return NextResponse.json(
      { error: "Voice assistant encountered an error processing your request." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const access = await requireBusinessAccess(user.id, businessId);
  if (access.error || !access.business) return access.error!;

  await prisma.voiceConversation.deleteMany({
    where: {
      businessId: access.business.id,
      userId: user.id,
    },
  });

  return NextResponse.json({ message: "Conversation history cleared." });
}
