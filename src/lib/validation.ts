import { z } from "zod";
import {
  BUSINESS_CATEGORIES,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  FINANCIAL_YEAR_STARTS,
  INCOME_CATEGORIES,
  SUPPORTED_LANGUAGES,
} from "@/lib/constants";

const languageCodes = SUPPORTED_LANGUAGES.map((l) => l.code) as [string, ...string[]];
const currencyCodes = CURRENCIES.map((c) => c.code) as [string, ...string[]];

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
    mobile: z
      .string()
      .trim()
      .optional()
      .refine(
        (v) => !v || /^[+\d\s()-]{7,20}$/.test(v),
        "Please enter a valid mobile number"
      ),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[A-Za-z]/, "Password must include at least one letter")
      .regex(/\d/, "Password must include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, "Invalid reset token"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Za-z]/, "Password must include at least one letter")
      .regex(/\d/, "Password must include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const businessSchema = z.object({
  storeName: z.string().trim().min(2, "Store or business name is required").max(120),
  ownerName: z.string().trim().min(2, "Owner name is required").max(100),
  category: z.enum(BUSINESS_CATEGORIES),
  description: z.string().trim().max(500).optional().nullable(),
  location: z.string().trim().min(2, "Business location is required").max(160),
  currency: z.enum(currencyCodes).default("INR"),
  preferredLanguage: z.enum(languageCodes).default("en-IN"),
  financialYearStart: z.enum(FINANCIAL_YEAR_STARTS).default("April"),
  openingDate: z.string().optional().nullable(),
  briefingTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Briefing time must be HH:MM")
    .optional(),
  notificationsEnabled: z.boolean().optional(),
  voiceAutoSpeak: z.boolean().optional(),
});

const allCategories = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES] as [string, ...string[]];

export const transactionSchema = z.object({
  businessId: z.string().optional(),
  amount: z.coerce
    .number()
    .positive("Amount must be greater than zero")
    .max(1_000_000_000, "Amount exceeds supported maximum"),
  transactionType: z.enum(["INCOME", "EXPENSE"]),
  category: z.enum(allCategories),
  description: z.string().trim().min(1, "Description is required").max(300),
  transactionDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Valid transaction date is required",
  }),
  paymentMethod: z
    .enum(["CASH", "UPI", "BANK_TRANSFER", "CARD", "CREDIT", "OTHER"])
    .default("CASH"),
  source: z.enum(["VOICE", "MANUAL"]).default("MANUAL"),
  confirmationStatus: z.enum(["CONFIRMED", "PENDING", "CANCELLED"]).default("CONFIRMED"),
  voiceTranscript: z.string().max(600).optional().nullable(),
});

export const scenarioInputSchema = z.object({
  businessId: z.string().optional(),
  scenarioName: z.string().trim().min(2, "Scenario name is required").max(120),
  priceChangePct: z.coerce.number().min(-90).max(300).default(0),
  salesVolumeChangePct: z.coerce.number().min(-95).max(300).default(0),
  supplierCostChangePct: z.coerce.number().min(-90).max(300).default(0),
  transportCostChangePct: z.coerce.number().min(-90).max(300).default(0),
  discountPct: z.coerce.number().min(0).max(80).default(0),
  monthlyRentDelta: z.coerce.number().min(-1_000_000).max(1_000_000).default(0),
  monthlyStaffDelta: z.coerce.number().min(-1_000_000).max(1_000_000).default(0),
  otherExpenseDelta: z.coerce.number().min(-1_000_000).max(1_000_000).default(0),
  periodDays: z.coerce.number().int().min(1).max(365).default(30),
  save: z.boolean().optional().default(false),
});
