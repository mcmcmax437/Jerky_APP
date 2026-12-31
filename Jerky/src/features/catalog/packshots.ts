const packshots: Record<string, string> = {
  original: "/catalog/original.jpg",
  teriyaki: "/catalog/teriyaki.jpg",
  "hot-chili": "/catalog/hot-chili.jpg",
  "black-pepper": "/catalog/black-pepper.jpg",
  honey: "/catalog/honey.jpg",
  smoked: "/catalog/smoked.jpg",
};

export const catalogPackshotFallback = "/catalog/unknown.jpg";

/** The render made for this exact flavor, if there is one. */
export function ownPackshot(slug: string): string | undefined {
  return packshots[slug];
}

export function catalogPackshot(slug: string) {
  return ownPackshot(slug) ?? catalogPackshotFallback;
}

/** The flavor whose render this is, or undefined for uploaded photos. */
export function packSlug(src: string): string | undefined {
  return Object.keys(packshots).find((key) => packshots[key] === src);
}

/** The same render without its background, or undefined for uploaded photos. */
export function packCutout(src: string): string | undefined {
  const slug = packSlug(src);
  return slug && `/catalog/cutout/${slug}.webp`;
}
