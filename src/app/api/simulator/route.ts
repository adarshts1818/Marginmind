import { NextResponse } from "next/server";
import { requireAuth, requireBusinessAccess } from "@/lib/auth";
import { runWhatIfSimulation } from "@/lib/finance/simulator";
import { prisma } from "@/lib/prisma";
import { scenarioInputSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const businessId = url.searchParams.get("businessId");
  const access = await requireBusinessAccess(user.id, businessId);
  if (access.error || !access.business) return access.error!;

  const scenarios = await prisma.financialScenario.findMany({
    where: { businessId: access.business.id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return NextResponse.json({
    scenarios: scenarios.map((s) => ({
      id: s.id,
      scenarioName: s.scenarioName,
      inputParameters: JSON.parse(s.inputParameters),
      assumptions: JSON.parse(s.assumptions),
      calculatedResults: JSON.parse(s.calculatedResults),
      createdAt: s.createdAt,
    })),
  });
}

export async function POST(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = scenarioInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid simulation parameters" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const access = await requireBusinessAccess(user.id, d.businessId);
    if (access.error || !access.business) return access.error!;

    const transactions = await prisma.transaction.findMany({
      where: { businessId: access.business.id },
    });

    const result = runWhatIfSimulation(transactions, d, access.business.currency);

    let savedScenario = null;
    if (d.save) {
      savedScenario = await prisma.financialScenario.create({
        data: {
          businessId: access.business.id,
          scenarioName: d.scenarioName,
          inputParameters: JSON.stringify(d),
          assumptions: JSON.stringify(result.assumptions),
          calculatedResults: JSON.stringify(result),
        },
      });
    }

    return NextResponse.json({
      result,
      savedId: savedScenario?.id ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to calculate simulation." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Scenario id is required." }, { status: 400 });
  }

  const scenario = await prisma.financialScenario.findUnique({
    where: { id },
    include: { business: { select: { ownerId: true } } },
  });

  if (!scenario || scenario.business.ownerId !== user.id) {
    return NextResponse.json(
      { error: "Scenario not found or access denied." },
      { status: 404 }
    );
  }

  await prisma.financialScenario.delete({ where: { id: scenario.id } });
  return NextResponse.json({ message: "Scenario removed." });
}
