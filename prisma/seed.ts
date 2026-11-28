import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@abcsupermarket.in";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Demo user already exists:", email);
    return;
  }

  const passwordHash = await bcrypt.hash("DemoStore123", 12);
  const user = await prisma.user.create({
    data: {
      name: "Adarsh",
      email,
      mobile: "+91 98765 43210",
      passwordHash,
      emailVerified: true,
      hasCompletedWelcome: false,
    },
  });

  const business = await prisma.business.create({
    data: {
      ownerId: user.id,
      storeName: "ABC Supermarket",
      ownerName: "Adarsh",
      category: "Grocery store",
      description: "Neighborhood grocery and daily essentials store",
      location: "Anna Nagar, Chennai",
      currency: "INR",
      preferredLanguage: "ta-IN",
      financialYearStart: "April",
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { activeBusinessId: business.id },
  });

  const now = new Date();
  const daysAgo = (d: number) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - d);
    return dt;
  };

  await prisma.transaction.createMany({
    data: [
      {
        businessId: business.id,
        amount: 14500,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Morning & evening counter sales",
        transactionDate: daysAgo(1),
        paymentMethod: "UPI",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        businessId: business.id,
        amount: 8200,
        transactionType: "EXPENSE",
        category: "Purchases",
        description: "Wholesale rice and pulses restock",
        transactionDate: daysAgo(2),
        paymentMethod: "BANK_TRANSFER",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        businessId: business.id,
        amount: 4600,
        transactionType: "EXPENSE",
        category: "Electricity",
        description: "Current month cold storage & shop EB bill",
        transactionDate: daysAgo(5),
        paymentMethod: "UPI",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        businessId: business.id,
        amount: 3600,
        transactionType: "EXPENSE",
        category: "Electricity",
        description: "Previous month EB bill",
        transactionDate: daysAgo(36),
        paymentMethod: "UPI",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
      {
        businessId: business.id,
        amount: 18000,
        transactionType: "INCOME",
        category: "Product sales",
        description: "Weekend grocery sales",
        transactionDate: daysAgo(40),
        paymentMethod: "CASH",
        source: "MANUAL",
        confirmationStatus: "CONFIRMED",
      },
    ],
  });

  console.log("Seeded demo account:", email, "Password: DemoStore123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
