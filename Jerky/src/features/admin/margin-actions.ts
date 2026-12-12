"use server";

import { requireAdmin } from "@/features/auth/guards";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { isLocale } from "@/lib/i18n/locales";
import { targetMarginKey } from "./margin";

export async function saveTargetMargin(formData: FormData) {
  await requireAdmin("/pl/admin/products");
  const requested = String(formData.get("locale") ?? "pl");
  const locale = isLocale(requested) ? requested : "pl";
  const productId = String(formData.get("productId") ?? "").slice(0, 40);
  const back = `/${locale}/admin/products/${productId}`;
  const text = String(formData.get("target") ?? "").trim().replace(",", ".");
  const value = /^\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN;
  if (!Number.isFinite(value) || value > 95) redirect(`${back}?margin=error`);
  await prisma.adminSetting.upsert({
    where: { key: targetMarginKey },
    create: { key: targetMarginKey, value: String(value) },
    update: { value: String(value) },
  });
  redirect(`${back}?saved=1`);
}
