import { localeTag, type Locale } from "@/lib/i18n/locales";

export function formatPrice(
  amountMinor: number | null,
  locale: Locale,
  comingSoon: string,
): string {
  if (amountMinor == null) return comingSoon;
  return new Intl.NumberFormat(localeTag(locale), {
    style: "currency",
    currency: "PLN",
  }).format(amountMinor / 100);
}

export function formatAmount(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(localeTag(locale), {
    style: "currency",
    currency: "PLN",
  }).format(amount);
}

export function formatWeight(grams: number, locale: Locale): string {
  return `${new Intl.NumberFormat(localeTag(locale)).format(grams)}\u00a0${locale === "uk" ? "г" : "g"}`;
}

export function formatDate(value: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(localeTag(locale), { dateStyle: "long" }).format(value);
}

export function formatDateTime(value: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(localeTag(locale), {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

/** 42 → "42,0 %" in pl and uk, "42.0%" in en. */
export function formatPercent(value: number, locale: Locale, digits = 1): string {
  return new Intl.NumberFormat(localeTag(locale), {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value / 100);
}

export function formatNumber(value: number, locale: Locale, digits = 3): string {
  return new Intl.NumberFormat(localeTag(locale), { maximumFractionDigits: digits }).format(value);
}
