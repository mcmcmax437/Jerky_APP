import { prisma } from "@/lib/db/prisma";

export const targetMarginKey = "target-margin";
export const defaultTargetMargin = 60;

export async function getTargetMargin() {
  const row = await prisma.adminSetting.findUnique({ where: { key: targetMarginKey }, select: { value: true } });
  const value = Number(row?.value);
  return row && Number.isFinite(value) && value >= 0 && value <= 95 ? value : defaultTargetMargin;
}
