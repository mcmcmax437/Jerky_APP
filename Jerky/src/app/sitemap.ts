import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db/prisma";
import { locales } from "@/lib/i18n/locales";
import { languageAlternates, publicPaths, siteIndexable, siteOrigin } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteIndexable()) return [];
  const products = await prisma.product.findMany({
    where: { published: true },
    orderBy: { sortOrder: "asc" },
    select: { slug: true, updatedAt: true },
  });
  const pages = [
    ...publicPaths.map((rest) => ({ rest, lastModified: undefined as Date | undefined })),
    ...products.map((product) => ({ rest: `/product/${product.slug}`, lastModified: product.updatedAt })),
  ];
  return pages.flatMap(({ rest, lastModified }) =>
    locales.map((locale) => ({
      url: `${siteOrigin()}/${locale}${rest}`,
      lastModified,
      alternates: { languages: languageAlternates(rest) },
    })),
  );
}
