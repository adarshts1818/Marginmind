export const BUSINESS_CATEGORIES = [
  "Grocery store",
  "Clothing store",
  "Restaurant",
  "Retail shop",
  "Electronics shop",
  "Pharmacy",
  "Small manufacturing",
  "Service business",
  "Other",
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export const INCOME_CATEGORIES = [
  "Product sales",
  "Service revenue",
  "Other income",
] as const;

export const EXPENSE_CATEGORIES = [
  "Purchases",
  "Supplier payments",
  "Employee wages",
  "Rent",
  "Electricity",
  "Transportation",
  "Packaging",
  "Maintenance",
  "Marketing",
  "Taxes",
  "Other expenses",
] as const;

export const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CARD", label: "Card" },
  { value: "CREDIT", label: "Credit / Udhaar" },
  { value: "OTHER", label: "Other" },
] as const;

export const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "Indian Rupee (INR ₹)" },
  { code: "USD", symbol: "$", label: "US Dollar (USD $)" },
  { code: "EUR", symbol: "€", label: "Euro (EUR €)" },
  { code: "GBP", symbol: "£", label: "British Pound (GBP £)" },
  { code: "AED", symbol: "د.إ", label: "UAE Dirham (AED)" },
] as const;

export const FINANCIAL_YEAR_STARTS = [
  "April",
  "January",
  "July",
  "October",
] as const;

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  shortLabel: string;
  bcp47: string;
  samplePrompt: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: "auto",
    name: "Auto-Detect (Code-Mixed)",
    nativeName: "Auto / Mixed (Tanglish, Hinglish...)",
    shortLabel: "Auto",
    bcp47: "en-IN",
    samplePrompt: "Innikki 5000 rupees sales aachu.",
  },
  {
    code: "ta-IN",
    name: "Tamil",
    nativeName: "தமிழ்",
    shortLabel: "TA",
    bcp47: "ta-IN",
    samplePrompt: "இன்று கடையில் ₹3,000 விற்பனை ஆனது.",
  },
  {
    code: "hi-IN",
    name: "Hindi",
    nativeName: "हिन्दी",
    shortLabel: "HI",
    bcp47: "hi-IN",
    samplePrompt: "आज मेरी दुकान में ₹5,000 की बिक्री हुई।",
  },
  {
    code: "en-IN",
    name: "English",
    nativeName: "English (India)",
    shortLabel: "EN",
    bcp47: "en-IN",
    samplePrompt: "I paid ₹1,500 to my supplier today.",
  },
  {
    code: "kn-IN",
    name: "Kannada",
    nativeName: "ಕನ್ನಡ",
    shortLabel: "KN",
    bcp47: "kn-IN",
    samplePrompt: "ಇಂದು ನಾನು ₹3,000 ಮಾರಾಟ ಮಾಡಿದ್ದೇನೆ.",
  },
  {
    code: "ml-IN",
    name: "Malayalam",
    nativeName: "മലയാളം",
    shortLabel: "ML",
    bcp47: "ml-IN",
    samplePrompt: "ഇന്ന് ₹2,000 വിൽപ്പന നടത്തി.",
  },
  {
    code: "te-IN",
    name: "Telugu",
    nativeName: "తెలుగు",
    shortLabel: "TE",
    bcp47: "te-IN",
    samplePrompt: "ఈరోజు ₹4,000 అమ్మకాలు జరిగాయి.",
  },
];

export function getLanguageOption(code: string): LanguageOption {
  return (
    SUPPORTED_LANGUAGES.find((l) => l.code === code) ??
    SUPPORTED_LANGUAGES.find((l) => l.code === "en-IN")!
  );
}
