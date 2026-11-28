import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const statusSchema = z.object({
  status: z.enum(["ACTIVE", "REVIEWED", "DISMISSED"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  const { id } = await context.params;
  const alert = await prisma.financialAlert.findUnique({
    where: { id },
    include: { business: { select: { ownerId: true } } },
  });

  if (!alert || alert.business.ownerId !== user.id) {
    return NextResponse.json(
      { error: "Alert not found or access denied." },
      { status: 404 }
    );
  }

  try {
    const body = await req.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid alert status." }, { status: 400 });
    }

    const updated = await prisma.financialAlert.update({
      where: { id: alert.id },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ alert: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update alert status." },
      { status: 500 }
    );
  }
}
