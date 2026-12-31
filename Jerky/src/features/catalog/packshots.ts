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

/** The same render without its background, or undefined for uploaded photos. */
export function packCutout(src: string): string | undefined {
  const slug = Object.keys(packshots).find((key) => packshots[key] === src);
  return slug && `/catalog/cutout/${slug}.webp`;
}
