export function formatCurrency(
  amount: number,
  currencyCode: string = "INR",
  options?: { compact?: boolean; decimals?: number }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  const decimals = options?.decimals ?? (Number.isInteger(safeAmount) ? 0 : 2);

  if (options?.compact && Math.abs(safeAmount) >= 1000) {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(safeAmount);
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}

export function formatPercent(value: number, decimals: number = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function formatDate(dateInput: Date | string, includeTime = false): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime
      ? {
          hour: "2-digit",
          minute: "2-digit",
        }
      : {}),
  }).format(date);
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
