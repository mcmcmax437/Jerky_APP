"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Price } from "@/components/product/Price";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/features/cart/cart-context";
import { quoteCart } from "@/features/checkout/actions";
import type { Quote } from "@/features/cart/quote";
import { formatWeight } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

export function CartView({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { lines, setQuantity, remove } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);

  useEffect(() => {
    let active = true;
    void quoteCart(locale, lines).then((next) => {
      if (active) setQuote(next);
    });
    return () => {
      active = false;
    };
  }, [locale, lines]);

  if (lines.length === 0) {
    return (
      <div className="max-w-xl">
        <p className="text-lg">{dict.cart.empty}</p>
        <div className="mt-8">
          <Button href={`/${locale}/shop`}>
            {dict.cart.toShop}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <ul className="rise divide-y divide-bone/12 border-y border-bone/12">
        {lines.map((line) => {
          const priced =
            quote?.lines.find((item) => item.slug === line.slug && item.size === line.size) ??
            quote?.lines.find((item) => item.slug === line.slug);
          const lineTotal =
            priced == null || priced.unitPriceMinor == null ? null : priced.unitPriceMinor * line.quantity;
          return (
            <li key={`${line.slug}-${line.size ?? "plain"}`} className="grid gap-4 py-6 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:items-center">
              {priced?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={priced.image} alt="" className="h-24 w-24 bg-coal object-cover" />
              ) : (
                <div className="h-24 w-24 bg-soot" />
              )}
              <div>
                <h2 className="font-display text-[28px] leading-none font-normal tracking-[0.03em] md:text-[34px]">
                  {priced?.name ?? line.slug}
                </h2>
                <p className="mt-1 text-sm text-ash">
                  {formatWeight(line.size ? Number(line.size) : (priced?.netWeightG ?? 100), locale)}
                </p>
                <label className="mt-4 flex items-center gap-3 text-sm">
                  <span>{dict.cart.quantity}</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={line.quantity}
                    onChange={(event) => setQuantity(line.slug, Number(event.target.value), line.size)}
                    className="h-11 w-20 rounded-md border border-bone/12 bg-soot px-3 py-2 tabular-nums outline-none focus-visible:border-bone/60"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end">
                <Price
                  amountMinor={priced ? lineTotal : null}
                  locale={locale}
                  comingSoon={dict.price.comingSoon}
                />
                <button
                  type="button"
                  onClick={() => remove(line.slug, line.size)}
                  className="min-h-11 text-sm font-medium text-ash hover:text-bone focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                >
                  {dict.cart.remove}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <aside className="h-fit rounded-lg border border-bone/12 bg-soot p-5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium">{dict.cart.total}</span>
          <Price
            amountMinor={quote?.totalMinor ?? null}
            locale={locale}
            comingSoon={dict.price.comingSoon}
          />
        </div>
        {quote?.pricePending ? (
          <p className="mt-4 text-base leading-relaxed text-ash">{dict.cart.pricePending}</p>
        ) : null}
        <p className="mt-4 text-base leading-relaxed text-ash">{dict.cart.note}</p>
        <div className="mt-6">
          <Button href={`/${locale}/checkout`} className="w-full">
            {dict.cart.checkout}
          </Button>
        </div>
        <Link href={`/${locale}/shop`} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium">
          {dict.cart.toShop}
        </Link>
      </aside>
    </div>
  );
}
