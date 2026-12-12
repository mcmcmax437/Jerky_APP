"use server";

import { requireAdmin } from "@/features/auth/guards";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { isLocale, type Locale } from "@/lib/i18n/locales";

const statuses = ["PENDING", "APPROVED", "REJECTED", "HIDDEN"] as const;

function localeFrom(formData: FormData): Locale {
  const value = String(formData.get("locale") ?? "pl");
  return isLocale(value) ? value : "pl";
}

export async function setReviewStatus(formData: FormData) {
  await requireAdmin("/pl/admin/reviews");
  const locale = localeFrom(formData);
  const status = statuses.find((item) => item === formData.get("status"));
  const id = String(formData.get("id") ?? "");
  if (status) {
    const review = await prisma.customerReview.update({
      where: { id },
      data: { status },
      select: { product: { select: { slug: true } } },
    });
    for (const code of ["pl", "uk", "en"]) revalidatePath(`/${code}/product/${review.product.slug}`);
  }
  redirect(`/${locale}/admin/reviews?saved=1`);
}
