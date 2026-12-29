import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBody, PageIntro } from "@/components/layout/PageIntro";
import { Price } from "@/components/product/Price";
import { Button } from "@/components/ui/Button";
import { isOrderStatus } from "@/features/admin/order-status";
import { catalogPackshot } from "@/features/catalog/packshots";
import { getSession } from "@/features/auth/session";
import { mayViewOrderDetails, rememberedGuestOrders } from "@/features/orders/access";
import { getTestOrder } from "@/features/orders/queries";
import { formatDate, formatPrice, formatWeight } from "@/lib/format";
import { readLocale } from "@/lib/i18n/request";

function packFromName(name: string, netWeightG: number) {
  const match = name.match(/^(.*) · (\d+) g$/);
  if (!match) return { title: name, grams: netWeightG };
  return { title: match[1], grams: Number(match[2]) };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { dict } = await readLocale(Promise.resolve({ locale }));
  return { title: dict.order.title };
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: localeParam, id } = await params;
  const { locale, dict } = await readLocale(Promise.resolve({ locale: localeParam }));
  const order = await getTestOrder(id);
  if (!order) notFound();
  const [session, remembered] = await Promise.all([getSession(), rememberedGuestOrders()]);
  const showDetails = mayViewOrderDetails(order, session, remembered);
  const status = isOrderStatus(order.status) ? dict.admin.statuses[order.status] : order.status;
  const address = [order.addressLine, order.postalCode, order.city, order.country].filter(Boolean).join(", ");

  return (
    <>
      <PageIntro title={dict.order.title} />
      <PageBody>
        <p className="max-w-3xl rounded-lg border border-bone/12 bg-soot px-5 py-4 text-base leading-relaxed">
          {dict.order.banner}
        </p>
        <dl className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div className="flex justify-between gap-4 border-b border-bone/12 pb-3">
            <dt className="min-w-0 text-ash">{dict.order.number}</dt>
            <dd className="min-w-0 text-right tabular-nums [overflow-wrap:anywhere]">{order.number}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-bone/12 pb-3">
            <dt className="min-w-0 text-ash">{dict.order.date}</dt>
            <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{formatDate(order.createdAt, locale)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-bone/12 pb-3">
            <dt className="min-w-0 text-ash">{dict.admin.status}</dt>
            <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{status}</dd>
          </div>
          {showDetails ? (
            <>
              <div className="flex justify-between gap-4 border-b border-bone/12 pb-3">
                <dt className="min-w-0 text-ash">{dict.checkout.name}</dt>
                <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{order.customerName}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-bone/12 pb-3">
                <dt className="min-w-0 text-ash">{dict.checkout.email}</dt>
                <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{order.email}</dd>
              </div>
              {order.phone ? (
                <div className="flex justify-between gap-4 border-b border-bone/12 pb-3">
                  <dt className="min-w-0 text-ash">{dict.checkout.phone}</dt>
                  <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{order.phone}</dd>
                </div>
              ) : null}
              {address ? (
                <div className="flex justify-between gap-4 border-b border-bone/12 pb-3 sm:col-span-2">
                  <dt className="min-w-0 text-ash">{dict.checkout.address}</dt>
                  <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{address}</dd>
                </div>
              ) : null}
            </>
          ) : null}
        </dl>
        <ul className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-3">
          {order.items.map((item) => {
            const pack = packFromName(item.name, item.netWeightG);
            return (
              <li key={item.id}>
                <Link href={`/${locale}/product/${item.slug}`} className="flex items-center gap-3 rounded-lg border border-bone/12 bg-soot p-3 sm:gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={catalogPackshot(item.slug)} alt="" className="h-24 w-20 shrink-0 rounded-md bg-coal object-cover sm:h-28 sm:w-24" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-2xl leading-none font-medium [overflow-wrap:anywhere] sm:text-[28px] md:text-[34px]">{pack.title}</span>
                    <span className="mt-2 block text-sm text-ash">
                      {dict.product.packSize}: {formatWeight(pack.grams, locale)}
                    </span>
                    <span className="mt-1 block text-sm text-ash">
                      {dict.cart.quantity}: {item.quantity}
                    </span>
                    <span className="mt-1 block text-sm tabular-nums text-ash">
                      {formatPrice(item.unitPriceMinor, locale, dict.price.comingSoon)}
                    </span>
                  </span>
                  <Price amountMinor={item.lineTotalMinor} locale={locale} comingSoon={dict.price.comingSoon} />
                </Link>
              </li>
            );
          })}
        </ul>
        {order.discountMinor ? (
          <div className="flex max-w-3xl items-center justify-between text-ash">
            <span className="text-sm font-medium">
              {dict.promo.discount} ({order.promoCode})
            </span>
            <span className="tabular-nums">−{formatPrice(order.discountMinor, locale, dict.price.comingSoon)}</span>
          </div>
        ) : null}
        <div className="flex max-w-3xl items-center justify-between">
          <span className="text-sm font-medium">{dict.cart.total}</span>
          <Price amountMinor={order.totalMinor} locale={locale} comingSoon={dict.price.comingSoon} />
        </div>
        <div>
          <Button href={`/${locale}/shop`}>
            {dict.order.back}
          </Button>
        </div>
      </PageBody>
    </>
  );
}
