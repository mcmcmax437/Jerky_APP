"use server";

import { requireAdmin } from "@/features/auth/guards";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { isLocale, defaultLocale, type Locale } from "@/lib/i18n/locales";

export async function setPanelLocale(formData: FormData) {
  await requireAdmin("/pl/admin/settings");
  const requested = String(formData.get("locale") ?? "");
  const target: Locale = isLocale(requested) ? requested : defaultLocale;
  await prisma.adminSetting.upsert({
    where: { key: "panel-locale" },
    update: { value: target },
    create: { key: "panel-locale", value: target },
  });
  redirect(`/${target}/admin/settings?saved=1`);
}

export async function setSiteClosed(formData: FormData) {
  await requireAdmin("/pl/admin/settings");
  const locale = String(formData.get("current") ?? "");
  const target = isLocale(locale) ? locale : defaultLocale;
  const closed = String(formData.get("closed") ?? "") === "1";
  await prisma.adminSetting.upsert({
    where: { key: "site-closed" },
    update: { value: closed ? "1" : "0" },
    create: { key: "site-closed", value: closed ? "1" : "0" },
  });
  redirect(`/${target}/admin/settings?saved=1`);
}
