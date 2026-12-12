"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/features/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { buckets, isSpamTrap, take } from "@/lib/security/limit";
import { reviewableOrder } from "./queries";

function localeFrom(formData: FormData): Locale {
  const value = String(formData.get("locale") ?? "pl");
  return isLocale(value) ? value : "pl";
}

/** A customer review of a product from one of their delivered orders. It waits for moderation. */
export async function submitReview(formData: FormData) {
  const locale = localeFrom(formData);
  const slug = String(formData.get("slug") ?? "").slice(0, 80);
  const back = `/${locale}/product/${encodeURIComponent(slug)}`;
  const user = await requireUser(back);

  if (isSpamTrap(String(formData.get("company") ?? ""))) redirect(`${back}?review=sent#reviews`);
  if (!(await take("review-user", user.id, buckets.reviewUser))) redirect(`${back}?review=limited#reviews`);

  const rating = Number(formData.get("rating"));
  const body = String(formData.get("body") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim() || user.name;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || body.length < 10 || body.length > 2000 || displayName.length > 80) {
    redirect(`${back}?review=invalid#reviews`);
  }

  const product = await prisma.product.findFirst({ where: { slug, published: true }, select: { id: true } });
  if (!product) redirect(`/${locale}/shop`);
  const order = await reviewableOrder(user.id, product.id);
  if (!order) redirect(`${back}?review=denied#reviews`);

  try {
    await prisma.customerReview.create({
      data: { productId: product.id, orderId: order.id, rating, body, displayName: displayName.slice(0, 80) },
    });
  } catch {
    // Two submits at once hit the unique (order, product) key: the first one counts.
  }
  redirect(`${back}?review=sent#reviews`);
}
