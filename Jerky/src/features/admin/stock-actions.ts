"use server";

import { requireAdmin } from "@/features/auth/guards";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { isLocale, type Locale } from "@/lib/i18n/locales";

function localeFrom(formData: FormData): Locale {
  const value = String(formData.get("locale") ?? "pl");
  return isLocale(value) ? value : "pl";
}

export async function setMinimumStock(formData: FormData) {
  await requireAdmin("/pl/admin/warehouse");
  const locale = localeFrom(formData);
  const id = String(formData.get("id") ?? "");
  const text = String(formData.get("minimum") ?? "").trim().replace(",", ".");
  if (text !== "" && !/^\d+(\.\d+)?$/.test(text)) redirect(`/${locale}/admin/warehouse?error=1`);
  const minimum = text === "" ? null : Math.round(Number(text) * 1000) / 1000;
  if (minimum != null && minimum > 100_000_000) redirect(`/${locale}/admin/warehouse?error=1`);
  await prisma.ingredient.updateMany({ where: { id }, data: { minStock: minimum } });
  redirect(`/${locale}/admin/warehouse?saved=1`);
}
