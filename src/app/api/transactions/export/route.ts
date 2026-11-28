import { NextResponse } from "next/server";
import { requireAuth, requireBusinessAccess } from "@/lib/auth";
import { buildCsv } from "@/lib/csv";
import { DatePreset, resolveDateRange } from "@/lib/finance/calculator";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const access = await requireBusinessAccess(user.id, businessId);
  if (access.error || !access.business) return access.error!;

  const type = url.searchParams.get("type");
  const category = url.searchParams.get("category");
  const preset = (url.searchParams.get("preset") as DatePreset | null) || "all";
  const startDate = url.searchParams.get("startDate");
  const endDate = url.searchParams.get("endDate");
  const range = resolveDateRange(preset, startDate, endDate);

  const transactions = await prisma.transaction.findMany({
    where: {
      businessId: access.business.id,
      ...(type && type !== "ALL" ? { transactionType: type } : {}),
      ...(category && category !== "ALL" ? { category } : {}),
      ...(range.start || range.end
        ? {
            transactionDate: {
              ...(range.start ? { gte: range.start } : {}),
              ...(range.end ? { lte: range.end } : {}),
            },
          }
        : {}),
    },
    orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
  });

  const csv = buildCsv(
    [
      "Transaction ID",
      "Date",
      "Type",
      "Category",
      "Description",
      "Amount",
      "Currency",
      "Payment Method",
      "Source",
      "Status",
    ],
    transactions.map((t) => [
      t.id,
      t.transactionDate.toISOString().slice(0, 10),
      t.transactionType,
      t.category,
      t.description,
      t.amount.toFixed(2),
      access.business!.currency,
      t.paymentMethod,
      t.source,
      t.confirmationStatus,
    ])
  );

  const safeSlug = access.business.storeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeSlug || "marginmind"}-transactions.csv"`,
    },
  });
}
