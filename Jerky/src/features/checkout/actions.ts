"use server";

import { after } from "next/server";
import { getSession } from "@/features/auth/session";
import { mailNewOrder } from "@/features/notifications/mails";
import { rememberGuestOrder } from "@/features/orders/access";
import { prisma } from "@/lib/db/prisma";
import { buckets, clientAddress, isSpamTrap, take } from "@/lib/security/limit";
import { buildQuote, type CartLine, type Quote } from "@/features/cart/quote";
import { applyPromo, normalizePromoCode, type PromoProblem } from "@/features/cart/promo";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { z } from "zod";

const itemSchema = z.object({
  slug: z.string().trim().min(1).max(80),
  quantity: z.number().int().min(1).max(20),
  size: z.enum(["50", "100", "250", "500"]).optional(),
});

const checkoutSchema = z.object({
  locale: z.enum(["pl", "uk", "en"]),
  customerName: z.string().trim().min(2).max(160),
  email: z.email().max(190),
  phone: z.string().trim().max(40),
  country: z.string().trim().max(80),
  city: z.string().trim().min(2).max(120),
  postalCode: z.string().trim().min(2).max(20),
  addressLine: z.string().trim().min(3).max(255),
  items: z.array(itemSchema).min(1).max(20),
  company: z.string().max(200).optional(),
  promoCode: z.string().max(60).optional(),
});

export type CheckoutField =
  | "customerName"
  | "email"
  | "city"
  | "postalCode"
  | "addressLine"
  | "items"
  | "limited"
  | "promoCode";

export type CheckoutResult =
  | { ok: true; id: string; number: string }
  | { ok: false; field: CheckoutField; promo?: PromoProblem };

export type PromoCheck =
  | { ok: true; code: string; discountMinor: number; totalMinor: number }
  | { ok: false; problem: PromoProblem };

/** Preview of a code for the checkout form. The order itself checks the code again. */
export async function checkPromoCode(locale: string, items: CartLine[], code: string): Promise<PromoCheck> {
  const normalized = normalizePromoCode(code);
  if (!normalized) return { ok: false, problem: "unknown" };
  const allowed = await take("promo-ip", await clientAddress(), buckets.promoIp);
  if (!allowed) return { ok: false, problem: "unknown" };
  const quote = await quoteCart(locale, items);
  const promo = await prisma.promoCode.findUnique({ where: { code: normalized } });
  const result = applyPromo(promo, quote.subtotalMinor, new Date());
  if (!result.ok) return result;
  return { ok: true, code: normalized, discountMinor: result.discountMinor, totalMinor: (quote.subtotalMinor ?? 0) - result.discountMinor };
}

async function loadQuote(locale: Locale, items: CartLine[]): Promise<Quote> {
  const slugs = [...new Set(items.map((item) => item.slug))];
  const products = await prisma.product.findMany({
    where: { published: true, slug: { in: slugs } },
    include: {
      translations: true,
      media: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  return buildQuote(
    items,
    products.map((product) => {
      const translation =
        product.translations.find((item) => item.locale === locale) ??
        product.translations.find((item) => item.locale === "pl") ??
        product.translations[0];
      return {
        id: product.id,
        slug: product.slug,
        name: translation?.name ?? product.slug,
        netWeightG: product.netWeightG,
        priceMinor: product.priceMinor,
        currency: product.currency,
        image: product.media[0]?.publicPath ?? null,
      };
    }),
  );
}

export async function quoteCart(locale: string, items: CartLine[]): Promise<Quote> {
  if (!isLocale(locale)) {
    return { lines: [], subtotalMinor: null, totalMinor: null, currency: "PLN", pricePending: false };
  }
  const parsed = z.array(itemSchema).max(20).safeParse(items);
  if (!parsed.success) {
    return { lines: [], subtotalMinor: null, totalMinor: null, currency: "PLN", pricePending: false };
  }
  return loadQuote(locale, parsed.data);
}

function fieldFromIssue(path: PropertyKey | undefined): CheckoutField {
  if (
    path === "customerName" ||
    path === "email" ||
    path === "city" ||
    path === "postalCode" ||
    path === "addressLine" ||
    path === "items"
  ) {
    return path;
  }
  return "items";
}

function orderNumber(day: string, sequence: number) {
  return `T-${day}-${String(sequence).padStart(4, "0")}`;
}

export async function placeTestOrder(input: unknown): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, field: fieldFromIssue(parsed.error.issues[0]?.path[0]) };
  }

  const data = parsed.data;
  const allowed = await take("checkout-ip", await clientAddress(), buckets.checkoutIp);
  if (!allowed) return { ok: false, field: "limited" };
  if (isSpamTrap(data.company)) return { ok: false, field: "items" };
  const session = await getSession();
  const quote = await loadQuote(data.locale, data.items);
  if (quote.lines.length === 0) return { ok: false, field: "items" };

  const promoCode = normalizePromoCode(data.promoCode ?? "");
  const day = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const placed = await prisma.$transaction(async (tx) => {
    let discountMinor: number | null = null;
    if (promoCode) {
      const promo = await tx.promoCode.findUnique({ where: { code: promoCode } });
      const result = applyPromo(promo, quote.subtotalMinor, new Date());
      if (!result.ok) return { problem: result.problem };
      // Counting the use in the same statement that checks the limit: two checkouts cannot both take the last use.
      const counted = await tx.$executeRaw`
        UPDATE \`PromoCode\` SET \`uses\` = \`uses\` + 1
        WHERE \`code\` = ${promoCode} AND (\`maxUses\` IS NULL OR \`uses\` < \`maxUses\`)`;
      if (counted !== 1) return { problem: "used" as const };
      discountMinor = result.discountMinor;
    }
    // One atomic statement takes the next number of the day and locks that row
    // until the order is written, so two checkouts never get the same number.
    await tx.$executeRaw`
      INSERT INTO \`OrderCounter\` (\`day\`, \`last\`) VALUES (${day}, 1)
      ON DUPLICATE KEY UPDATE \`last\` = \`last\` + 1`;
    const counter = await tx.orderCounter.findUniqueOrThrow({ where: { day } });
    const order = await tx.order.create({
      data: {
        number: orderNumber(day, counter.last),
        isTest: true,
        status: "NEW",
        locale: data.locale,
        customerName: data.customerName,
        email: data.email,
        phone: data.phone || null,
        country: data.country || null,
        city: data.city,
        postalCode: data.postalCode,
        addressLine: data.addressLine,
        subtotalMinor: quote.subtotalMinor,
        promoCode: discountMinor == null ? null : promoCode,
        discountMinor,
        totalMinor: quote.totalMinor == null ? null : quote.totalMinor - (discountMinor ?? 0),
        currency: "PLN",
        userId: session?.id,
        items: {
          create: quote.lines.map((line) => ({
            productId: line.productId,
            slug: line.slug,
            name: line.size ? `${line.name} · ${line.size} g` : line.name,
            netWeightG: line.netWeightG,
            unitPriceMinor: line.unitPriceMinor,
            quantity: line.quantity,
            lineTotalMinor: line.lineTotalMinor,
            currency: line.currency,
          })),
        },
        events: {
          create: {
            toStatus: "NEW",
            note: "Local test order. No payment and no delivery.",
          },
        },
      },
    });
    return { order };
  });

  if ("problem" in placed) return { ok: false, field: "promoCode", promo: placed.problem };
  const order = placed.order;
  if (!session) await rememberGuestOrder(order.id);
  // Mails go out after the response, so a slow SMTP server never delays checkout.
  after(() => mailNewOrder(order.id));
  return { ok: true, id: order.id, number: order.number };
}
