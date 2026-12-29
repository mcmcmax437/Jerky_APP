"use client";

import { useState } from "react";
import Link from "next/link";
import { PackSizePicker } from "@/components/product/PackSize";
import { buttonClass } from "@/components/ui/Button";
import { useCart } from "@/features/cart/cart-context";
import { MAX_QUANTITY, pricedPackGrams, type PackSize } from "@/features/cart/quote";
import { formatPrice, formatWeight } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

export function ProductBuy({
  locale,
  dict,
  slug,
  name,
  image,
  priceMinor,
}: {
  locale: Locale;
  dict: Dictionary;
  slug: string;
  name: string;
  image: string;
  priceMinor: number | null;
}) {
  const { add } = useCart();
  const [size, setSize] = useState<PackSize>("100");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(0);
  const grams = Number(size);
  const amount = grams === pricedPackGrams ? priceMinor : null;

  return (
    <div className="mt-6">
      <div className="flex items-end justify-between gap-4">
        <p className="font-sans text-[28px] leading-none font-medium tabular-nums text-bone">
          {formatPrice(amount, locale, dict.price.comingSoon)}
        </p>
        <p className="pb-1 text-sm text-ash">
          {dict.product.weight}: {formatWeight(grams, locale)}
        </p>
      </div>
      <p className="mt-6 text-sm font-medium text-ash">{dict.product.packSize}</p>
      <div className="mt-3">
        <PackSizePicker value={size} onChange={setSize} label={dict.product.packSize} locale={locale} />
      </div>
      <div className="mt-5 flex gap-3">
        <div className="flex h-12 items-center justify-between rounded-md border border-bone/12 w-32 shrink-0 sm:w-36">
          <button
            type="button"
            aria-label={`${dict.cart.quantity} −`}
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            className="grid h-11 w-11 place-items-center text-lg"
          >
            −
          </button>
          <span className="text-sm tabular-nums">{quantity}</span>
          <button
            type="button"
            aria-label={`${dict.cart.quantity} +`}
            onClick={() => setQuantity((current) => Math.min(MAX_QUANTITY, current + 1))}
            className="grid h-11 w-11 place-items-center text-lg"
          >
            +
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            add(slug, quantity, { name, image, priceMinor: amount }, size);
            setAdded((current) => current + 1);
          }}
          className={buttonClass("solid", "min-w-0 flex-1 !px-3")}
        >
          <span key={added} className={added > 0 ? "cart-bag-pop inline-flex" : "inline-flex"}>
            {added > 0 ? dict.product.added : dict.product.add}
          </span>
        </button>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-ash" role="status">
        {added > 0 ? dict.product.added : dict.product.addNote}
      </p>
      <Link href={`/${locale}/chat`} className="mt-1 inline-flex h-11 items-center text-sm text-bone underline decoration-copper underline-offset-4">
        {dict.chat.open}
      </Link>
    </div>
  );
}
