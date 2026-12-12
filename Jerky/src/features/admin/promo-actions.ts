"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/features/auth/guards";
import { normalizePromoCode } from "@/features/cart/promo";
import { prisma } from "@/lib/db/prisma";
import { isLocale } from "@/lib/i18n/locales";

function back(formData: FormData) {
  const value = String(formData.get("locale") ?? "pl");
  return `/${isLocale(value) ? value : "pl"}/admin/promo`;
}

function optionalNumber(formData: FormData, key: string): number | null | undefined {
  const text = String(formData.get(key) ?? "").trim().replace(",", ".");
  if (!text) return null;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

function optionalDate(formData: FormData, key: string, endOfDay = false): Date | null | undefined {
  const text = String(formData.get(key) ?? "").trim();
  if (!text) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return undefined;
  const date = new Date(`${text}T${endOfDay ? "23:59:59" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function createPromoCode(formData: FormData) {
  await requireAdmin("/pl/admin/promo");
  const target = back(formData);
  const code = normalizePromoCode(String(formData.get("code") ?? ""));
  const percent = optionalNumber(formData, "percentOff");
  const amount = optionalNumber(formData, "amountOff");
  const minimum = optionalNumber(formData, "minSubtotal");
  const maxUses = optionalNumber(formData, "maxUses");
  const startsAt = optionalDate(formData, "startsAt");
  const endsAt = optionalDate(formData, "endsAt", true);

  const valid =
    /^[A-Z0-9_-]{3,40}$/.test(code) &&
    percent !== undefined &&
    amount !== undefined &&
    minimum !== undefined &&
    maxUses !== undefined &&
    startsAt !== undefined &&
    endsAt !== undefined &&
    // Exactly one kind of discount.
    (percent == null) !== (amount == null) &&
    (percent == null || (Number.isInteger(percent) && percent >= 1 && percent <= 100)) &&
    (amount == null || amount > 0) &&
    (maxUses == null || (Number.isInteger(maxUses) && maxUses >= 1));
  if (!valid) redirect(`${target}?error=invalid`);

  const exists = await prisma.promoCode.findUnique({ where: { code }, select: { id: true } });
  if (exists) redirect(`${target}?error=exists`);

  await prisma.promoCode.create({
    data: {
      code,
      percentOff: percent,
      amountOffMinor: amount == null ? null : Math.round(amount * 100),
      minSubtotalMinor: minimum == null ? null : Math.round(minimum * 100),
      maxUses,
      startsAt,
      endsAt,
      note: String(formData.get("note") ?? "").trim().slice(0, 255) || null,
    },
  });
  revalidatePath(target);
  redirect(`${target}?saved=1`);
}

export async function togglePromoCode(formData: FormData) {
  await requireAdmin("/pl/admin/promo");
  const id = String(formData.get("id") ?? "").slice(0, 40);
  const promo = await prisma.promoCode.findUnique({ where: { id }, select: { active: true } });
  if (promo) await prisma.promoCode.update({ where: { id }, data: { active: !promo.active } });
  redirect(`${back(formData)}?saved=1`);
}

export async function deletePromoCode(formData: FormData) {
  await requireAdmin("/pl/admin/promo");
  const id = String(formData.get("id") ?? "").slice(0, 40);
  await prisma.promoCode.deleteMany({ where: { id } });
  redirect(`${back(formData)}?saved=1`);
}
