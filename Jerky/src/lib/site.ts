import { locales, localeTag, type Locale } from "@/lib/i18n/locales";

/** Public origin of the site, e.g. https://jerky.example.com. */
export function siteOrigin(): string {
  return (process.env.SITE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
}

/** Search engines may index the shop only when SITE_INDEXABLE=1. */
export function siteIndexable(): boolean {
  return process.env.SITE_INDEXABLE === "1";
}

/** Public pages without the locale prefix; "" is the home page. */
export const publicPaths = ["", "/shop", "/our-story", "/faq", "/contact", "/privacy", "/terms"] as const;

/** Areas that must never be indexed, per locale. */
export const privatePrefixes = ["/admin", "/account", "/checkout", "/cart", "/order-confirmation", "/chat", "/login", "/register"];

/** `/pl/shop` → `/shop`; null when the path has no locale prefix. */
export function stripLocale(pathname: string): string | null {
  const match = pathname.match(/^\/(pl|uk|en)(\/.*)?$/);
  if (!match) return null;
  return match[2] ?? "";
}

/** hreflang alternates for one page in every locale, plus x-default (Polish). */
export function languageAlternates(rest: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[localeTag(locale)] = `${siteOrigin()}/${locale}${rest}`;
  languages["x-default"] = `${siteOrigin()}/pl${rest}`;
  return languages;
}

export function ogLocale(locale: Locale): string {
  return { pl: "pl_PL", uk: "uk_UA", en: "en_GB" }[locale];
}
