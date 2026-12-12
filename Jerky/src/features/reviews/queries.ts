import { prisma } from "@/lib/db/prisma";

export async function listApprovedReviews(productId: string) {
  return prisma.customerReview.findMany({
    where: { productId, status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, rating: true, body: true, displayName: true, createdAt: true },
  });
}

/**
 * The delivered order of this user that may still be reviewed for this product:
 * the product was in it and no review for that order and product exists yet.
 */
export async function reviewableOrder(userId: string, productId: string) {
  return prisma.order.findFirst({
    where: {
      userId,
      status: "DELIVERED",
      items: { some: { productId } },
      reviews: { none: { productId } },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
}

export async function hasPendingReview(userId: string, productId: string) {
  const review = await prisma.customerReview.findFirst({
    where: { productId, status: "PENDING", order: { userId } },
    select: { id: true },
  });
  return review != null;
}

export type ReviewFormState = "login" | "open" | "pending" | "closed";

/** Approved reviews of a product and whether the current visitor may write one. */
export async function productReviews(slug: string, userId: string | null) {
  const product = await prisma.product.findFirst({ where: { slug, published: true }, select: { id: true } });
  if (!product) return { reviews: [], state: "closed" as ReviewFormState };
  const reviews = await listApprovedReviews(product.id);
  if (!userId) return { reviews, state: "login" as ReviewFormState };
  const [order, pending] = await Promise.all([reviewableOrder(userId, product.id), hasPendingReview(userId, product.id)]);
  const state: ReviewFormState = order ? "open" : pending ? "pending" : "closed";
  return { reviews, state };
}
