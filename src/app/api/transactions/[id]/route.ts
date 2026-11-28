import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { roundMoney } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { transactionSchema } from "@/lib/validation";

async function findOwnedTransaction(txId: string, userId: string) {
  const tx = await prisma.transaction.findUnique({
    where: { id: txId },
    include: { business: { select: { ownerId: true } } },
  });
  if (!tx || tx.business.ownerId !== userId) {
    return null;
  }
  return tx;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const { id } = await context.params;
  const tx = await findOwnedTransaction(id, user.id);
  if (!tx) {
    return NextResponse.json(
      { error: "Transaction not found or access denied." },
      { status: 404 }
    );
  }

  return NextResponse.json({ transaction: tx });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const { id } = await context.params;
  const existing = await findOwnedTransaction(id, user.id);
  if (!existing) {
    return NextResponse.json(
      { error: "Transaction not found or access denied." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = transactionSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update fields" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.transaction.update({
      where: { id: existing.id },
      data: {
        ...(d.amount !== undefined ? { amount: roundMoney(d.amount) } : {}),
        ...(d.transactionType !== undefined ? { transactionType: d.transactionType } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.transactionDate !== undefined
          ? { transactionDate: new Date(d.transactionDate) }
          : {}),
        ...(d.paymentMethod !== undefined ? { paymentMethod: d.paymentMethod } : {}),
        ...(d.confirmationStatus !== undefined
          ? { confirmationStatus: d.confirmationStatus }
          : {}),
      },
    });

    return NextResponse.json({ transaction: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update transaction." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const { id } = await context.params;
  const existing = await findOwnedTransaction(id, user.id);
  if (!existing) {
    return NextResponse.json(
      { error: "Transaction not found or access denied." },
      { status: 404 }
    );
  }

  await prisma.transaction.delete({ where: { id: existing.id } });
  return NextResponse.json({ message: "Transaction deleted." });
}
