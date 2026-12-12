import { prisma } from "@/lib/db/prisma";
import { isLocale } from "@/lib/i18n/locales";

const pathPattern = /^\/[a-z0-9/-]{0,60}$/;
const dayMs = 24 * 60 * 60 * 1000;

/** 00:00 UTC of the day that contains `time`, as the DATE column reads back. */
function utcDay(time: number) {
  return new Date(new Date(time).toISOString().slice(0, 10));
}

export async function recordVisit(locale: string, pathname: string) {
  if (!isLocale(locale) || !pathPattern.test(pathname)) return;
  // Sent as text, so the driver cannot shift the date by the server time zone.
  const day = new Date().toISOString().slice(0, 10);
  try {
    // One atomic statement, so concurrent page views are never lost.
    await prisma.$executeRaw`
      INSERT INTO \`PageVisit\` (\`locale\`, \`path\`, \`day\`, \`hits\`)
      VALUES (${locale}, ${pathname}, ${day}, 1)
      ON DUPLICATE KEY UPDATE \`hits\` = \`hits\` + 1`;
  } catch {
    // A broken counter must never break a page render.
  }
}

export async function listVisitCounts(days: number) {
  const rows = await prisma.pageVisit.findMany({
    where: { day: { gte: utcDay(Date.now() - days * dayMs) } },
    select: { locale: true, path: true, day: true, hits: true },
  });

  return rows.flatMap((row) => {
    if (!isLocale(row.locale) || row.hits < 1) return [];
    return [{ locale: row.locale, path: row.path, date: row.day.toISOString().slice(0, 10), hits: row.hits }];
  });
}
