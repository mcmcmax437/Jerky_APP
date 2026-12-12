import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n/locales";
import { privatePrefixes, siteIndexable, siteOrigin } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  if (!siteIndexable()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", ...locales.flatMap((locale) => privatePrefixes.map((prefix) => `/${locale}${prefix}`))],
    },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
