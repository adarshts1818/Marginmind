import { beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword, signSessionToken, verifySessionToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

describe("Authentication, Business Isolation & Security Verification", () => {
  const emailA = `ownerA_${Date.now()}@marginmind.test`;
  const emailB = `ownerB_${Date.now()}@marginmind.test`;
  let userAId = "";
  let userBId = "";
  let businessAId = "";
  let businessBId = "";
  let txAId = "";

  beforeAll(async () => {
    const hashA = await hashPassword("SecretPass123");
    const hashB = await hashPassword("OtherPass456");

    const userA = await prisma.user.create({
      data: { name: "Owner A", email: emailA, passwordHash: hashA },
    });
    const userB = await prisma.user.create({
      data: { name: "Owner B", email: emailB, passwordHash: hashB },
    });
    userAId = userA.id;
    userBId = userB.id;

    const bizA = await prisma.business.create({
      data: {
        ownerId: userA.id,
        storeName: "Alpha Grocers",
        ownerName: "Owner A",
        category: "Grocery store",
        location: "Chennai",
      },
    });
    const bizB = await prisma.business.create({
      data: {
        ownerId: userB.id,
        storeName: "Beta Textiles",
        ownerName: "Owner B",
        category: "Clothing store",
        location: "Madurai",
      },
    });
    businessAId = bizA.id;
    businessBId = bizB.id;

    const txA = await prisma.transaction.create({
      data: {
        businessId: businessAId,
        amount: 7500,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Owner A private sale",
        transactionDate: new Date(),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
    });
    txAId = txA.id;
  });

  it("hashes and verifies passwords securely and rejects invalid passwords", async () => {
    const hash = await hashPassword("StorePass99");
    expect(hash).not.toBe("StorePass99");
    expect(await verifyPassword("StorePass99", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens and rejects tampered tokens", async () => {
    const token = await signSessionToken({
      userId: userAId,
      email: emailA,
      tokenVersion: 1,
    });
    const decoded = await verifySessionToken(token);
    expect(decoded?.userId).toBe(userAId);
    expect(await verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it("enforces strict business and transaction isolation between Owner A and Owner B", async () => {
    const ownerBQueryForBizA = await prisma.business.findFirst({
      where: { id: businessAId, ownerId: userBId },
    });
    expect(ownerBQueryForBizA).toBeNull();

    const ownerBTxs = await prisma.transaction.findMany({
      where: { business: { ownerId: userBId } },
    });
    expect(ownerBTxs.some((t) => t.id === txAId)).toBe(false);

    const ownerATxs = await prisma.transaction.findMany({
      where: { businessId: businessAId, business: { ownerId: userAId } },
    });
    expect(ownerATxs.length).toBe(1);
    expect(ownerATxs[0].amount).toBe(7500);

    // Cleanup test accounts
    await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
    const deletedBizCheck = await prisma.business.findUnique({ where: { id: businessBId } });
    expect(deletedBizCheck).toBeNull();
  });
});
