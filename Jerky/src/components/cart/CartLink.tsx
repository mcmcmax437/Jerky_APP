"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/brand/Icon";
import { Price } from "@/components/product/Price";
import { catalogPackshot } from "@/features/catalog/packshots";
import { MAX_QUANTITY } from "@/features/cart/quote";
import { quoteCart } from "@/features/checkout/actions";
import { useCart } from "@/features/cart/cart-context";
import type { Quote } from "@/features/cart/quote";
import { formatWeight } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";

const openEvent = "jerky-cart-open";

function totalMinor(quote: Quote | null, lines: { slug: string; quantity: number }[]) {
  if (!quote || lines.length === 0) return null;
  let sum = 0;
  for (const line of lines) {
    const priced = quote.lines.find((item) => item.slug === line.slug);
    if (!priced || priced.unitPriceMinor == null) return null;
    sum += priced.unitPriceMinor * line.quantity;
  }
  return sum;
}

export function CartLink({
  locale,
  label,
  addedLabel,
  title,
  emptyLabel,
  quantityLabel,
  comingSoon,
  totalLabel,
  viewLabel,
  toShopLabel,
  closeLabel,
  removeLabel,
}: {
  locale: Locale;
  label: string;
  addedLabel: string;
  title: string;
  emptyLabel: string;
  quantityLabel: string;
  comingSoon: string;
  totalLabel: string;
  viewLabel: string;
  toShopLabel: string;
  closeLabel: string;
  removeLabel: string;
}) {
  const { lines, count, setQuantity, remove } = useCart();
  const [pulse, setPulse] = useState(0);
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const [justAdded, setJustAdded] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const shown = phase !== "closed";

  function closePanel() {
    setPhase((current) => (current === "open" ? "closing" : current));
  }

  // Close the panel on navigation (state adjusted during render, not in an effect).
  const [shownPath, setShownPath] = useState(pathname);
  if (shownPath !== pathname) {
    setShownPath(pathname);
    setPhase("closed");
  }

  useEffect(() => {
    const onAdded = () => {
      setPulse((current) => current + 1);
      setJustAdded(true);
      setPhase("open");
    };
    const onOpen = () => {
      setJustAdded(false);
      setPhase("open");
    };
    window.addEventListener("jerky-cart-added", onAdded);
    window.addEventListener(openEvent, onOpen);
    return () => {
      window.removeEventListener("jerky-cart-added", onAdded);
      window.removeEventListener(openEvent, onOpen);
    };
  }, []);

  useEffect(() => {
    if (phase !== "open") return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closePanel();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePanel();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "open") return;
    let active = true;
    void quoteCart(locale, lines).then((next) => {
      if (active) setQuote(next);
    });
    return () => {
      active = false;
    };
  }, [phase, locale, lines]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={phase === "open"}
        aria-controls="cart-pop"
        aria-label={count > 0 ? `${label}: ${count}` : label}
        onClick={() => {
          setJustAdded(false);
          setPhase((current) => (current === "open" ? "closing" : "open"));
        }}
        className="press relative inline-flex h-11 w-11 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
      >
        <span key={pulse} className={pulse > 0 ? "cart-bag-pop inline-flex" : "inline-flex"}>
          <Icon name="shopping-bag-01" size={18} />
        </span>
        {count > 0 ? (
          <span
            key={`count-${pulse}`}
            className={`absolute top-1 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-copper px-1 text-[10px] leading-none font-semibold text-coal tabular-nums ${pulse > 0 ? "cart-badge-pop" : ""}`}
          >
            {count}
          </span>
        ) : null}
      </button>
      {shown ? (
        <div
          id="cart-pop"
          role="dialog"
          aria-label={justAdded ? addedLabel : title}
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            if (!event.animationName.includes("cart-pop-out")) return;
            setPhase((current) => (current === "closing" ? "closed" : current));
          }}
          className={`${phase === "closing" ? "cart-pop-out" : "cart-pop-in"} fixed inset-x-3 top-[4.5rem] z-50 sm:absolute sm:inset-x-auto sm:top-[calc(100%+0.75rem)] sm:right-0 sm:w-[22rem] rounded-lg border border-bone/12 bg-soot p-4 text-bone shadow-2xl shadow-black/60`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-copper">
              {justAdded ? addedLabel : title}
            </p>
            <button
              type="button"
              aria-label={closeLabel}
              onClick={closePanel}
              className="-mt-2 -mr-2 grid h-11 w-11 place-items-center text-lg leading-none text-ash"
            >
              ×
            </button>
          </div>
          {lines.length === 0 ? (
            <div className="mt-4">
              <p className="text-base">{emptyLabel}</p>
              <Link
                href={`/${locale}/shop`}
                className="mt-4 flex h-11 items-center justify-center rounded-md bg-bone text-sm font-medium text-coal"
              >
                {toShopLabel}
              </Link>
            </div>
          ) : (
            <>
              <ul className="mt-3 max-h-[min(22rem,calc(100vh-12rem))] divide-y divide-bone/12 overflow-y-auto">
                {lines.map((line) => {
                  const priced =
                    quote?.lines.find((item) => item.slug === line.slug && item.size === line.size) ??
                    quote?.lines.find((item) => item.slug === line.slug);
                  const image = priced?.image || catalogPackshot(line.slug);
                  const lineTotal =
                    priced == null || priced.unitPriceMinor == null
                      ? null
                      : priced.unitPriceMinor * line.quantity;
                  return (
                    <li key={`${line.slug}-${line.size ?? "plain"}`} className="flex items-center gap-3 py-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image} alt="" className="h-16 w-14 shrink-0 rounded-lg bg-coal object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-[22px] leading-none font-medium">
                          {priced?.name ?? line.slug}
                        </p>
                        {line.size ? <p className="mt-1 text-sm font-medium">{formatWeight(Number(line.size), locale)}</p> : null}
                        {priced ? (
                          <Price
                            amountMinor={lineTotal}
                            locale={locale}
                            comingSoon={comingSoon}
                            className="mt-1 text-base"
                          />
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <button
                          type="button"
                          aria-label={removeLabel}
                          onClick={() => remove(line.slug, line.size)}
                          className="-mr-2 grid h-9 w-11 place-items-center text-base leading-none text-ash"
                        >
                          ×
                        </button>
                        <div className="flex h-11 items-center rounded-md border border-bone/12">
                          <button
                            type="button"
                            aria-label={`${quantityLabel} −`}
                            onClick={() => setQuantity(line.slug, line.quantity - 1, line.size)}
                            disabled={line.quantity <= 1}
                            className="grid h-11 w-10 place-items-center text-lg disabled:opacity-40"
                          >
                            −
                          </button>
                          <span className="w-6 text-center text-sm tabular-nums">{line.quantity}</span>
                          <button
                            type="button"
                            aria-label={`${quantityLabel} +`}
                            onClick={() => setQuantity(line.slug, Math.min(MAX_QUANTITY, line.quantity + 1), line.size)}
                            disabled={line.quantity >= MAX_QUANTITY}
                            className="grid h-11 w-10 place-items-center text-lg disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 flex items-center justify-between gap-4 border-t border-bone/12 pt-3">
                <span className="text-sm font-medium">{totalLabel}</span>
                {quote ? (
                  <Price
                    amountMinor={totalMinor(quote, lines)}
                    locale={locale}
                    comingSoon={comingSoon}
                    className="text-base"
                  />
                ) : null}
              </div>
              <Link
                href={`/${locale}/checkout`}
                className="mt-4 flex h-11 items-center justify-center rounded-md bg-bone text-sm font-medium text-coal"
              >
                {viewLabel}
              </Link>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
