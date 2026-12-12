/**
 * Umami (self-hosted, no cookies, no consent banner) is on only when both
 * UMAMI_SCRIPT_URL and UMAMI_WEBSITE_ID are set.
 */
export function analyticsConfig(): { src: string; websiteId: string; origin: string } | null {
  const src = process.env.UMAMI_SCRIPT_URL;
  const websiteId = process.env.UMAMI_WEBSITE_ID;
  if (!src || !websiteId || !/^[0-9a-f-]{36}$/i.test(websiteId)) return null;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:") return null;
    return { src: url.toString(), websiteId, origin: url.origin };
  } catch {
    return null;
  }
}
