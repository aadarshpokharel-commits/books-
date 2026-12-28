export function formatCurrency(
  amountInCents: number,
  currencySymbol = "$",
  currencyCode = "USD"
): string {
  const value = amountInCents / 100;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currencySymbol}${value.toFixed(Number.isInteger(value) ? 0 : 2)}`;
  }
}

export function formatDate(dateString?: string | null): string {
  if (!dateString) return "—";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return dateString;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function getBookPriceRange(
  formats: { price: number; isAvailable: boolean }[]
): { min: number; max: number } {
  const active = formats.filter((f) => f.isAvailable);
  const source = active.length > 0 ? active : formats;
  if (source.length === 0) return { min: 0, max: 0 };
  const prices = source.map((f) => f.price);
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
  };
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `AE-${year}-${rand}`;
}
