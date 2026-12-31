"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FlavorBar } from "@/components/product/FlavorBar";
import { PackPhoto } from "@/components/product/PackPhoto";
import { Price } from "@/components/product/Price";
import { buttonClass } from "@/components/ui/Button";
import { useCart } from "@/features/cart/cart-context";
import { catalogPackshot } from "@/features/catalog/packshots";
import type { CatalogProduct } from "@/features/catalog/types";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

export function ShopCard({
  product,
  locale,
  dict,
  view = "grid",
  compact = false,
}: {
  product: CatalogProduct;
  locale: Locale;
  dict: Dictionary;
  view?: "grid" | "list";
  /** Smaller lettering for rows of four. */
  compact?: boolean;
}) {
  const { add } = useCart();
  const [addedTick, setAddedTick] = useState(0);
  const [showAdded, setShowAdded] = useState(false);

  useEffect(() => {
    if (!showAdded) return;
    const timer = window.setTimeout(() => setShowAdded(false), 1600);
    return () => window.clearTimeout(timer);
  }, [addedTick, showAdded]);

  const src = product.images[0]?.src ?? catalogPackshot(product.slug);
  const group = product.accent === "bone" ? dict.home.classic : product.accent === "teriyaki" ? dict.home.sweet : dict.home.hot;
  const list = view === "list";

  return (
    <article className={`pack-card relative flex h-full ${list ? "items-center gap-5 md:gap-8" : "flex-col items-center pt-8 pb-10 text-center md:pt-12 md:pb-16"}`}>
      <PackPhoto src={src} className={list ? "aspect-[9/13] w-20 shrink-0 md:w-32" : "aspect-[9/13] w-[92%] md:w-[76%]"} />
      <div className={`flex min-w-0 flex-1 flex-col ${list ? "" : "w-full"} ${list ? "md:flex-row md:items-center md:justify-between md:gap-8" : "pt-5 md:pt-8"}`}>
        <div className="min-w-0">
          <h3 className={`pack-type font-display text-[19px] leading-tight font-normal ${compact ? "md:text-[22px]" : "md:text-[24px] lg:text-[30px]"}`}>
            {/* The link covers the whole card; the cart button sits above it. */}
            <Link
              href={`/${locale}/product/${product.slug}`}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-copper"
            >
              {product.name}
            </Link>
          </h3>
          <FlavorBar accent={product.accent} className={list ? "mt-2" : "mx-auto mt-3"} />
          <p className="mt-3 text-sm text-ash md:text-base">{group}</p>
          {product.approvedReviewCount > 0 && product.averageRating != null ? (
            <p className="mt-1 text-sm tabular-nums text-ash" aria-label={`${dict.product.reviewsTitle}: ${product.averageRating.toFixed(1)} / 5`}>
              {product.averageRating.toFixed(1)} / 5 ({product.approvedReviewCount})
            </p>
          ) : null}
        </div>
        <div className={list ? "mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-0" : "mt-auto pt-3"}>
          <Price amountMinor={product.priceMinor} locale={locale} comingSoon={dict.price.comingSoon} className="!text-base !font-normal text-bone" />
          <button
            type="button"
            onClick={() => {
              add(product.slug, 1, { name: product.name, image: src, priceMinor: product.priceMinor });
              setAddedTick((current) => current + 1);
              setShowAdded(true);
            }}
            className={buttonClass("solid", `relative z-10 !px-4 ${list ? "" : "mt-4 w-full max-w-56"}`)}
          >
            {showAdded ? dict.product.addedShort : dict.product.addShort}
            <span className="sr-only">, {product.name}</span>
          </button>
        </div>
      </div>
      <p className="sr-only" role="status">
        {showAdded ? dict.product.added : ""}
      </p>
    </article>
  );
}
