"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Honeypot } from "@/components/security/Honeypot";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/features/cart/cart-context";
import { checkPromoCode, placeTestOrder, type CheckoutField, type PromoCheck } from "@/features/checkout/actions";
import type { PromoProblem } from "@/features/cart/promo";
import { formatPrice } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

const fields = [
  ["customerName", "name", "text", true],
  ["email", "email", "email", true],
  ["phone", "phone", "text", false],
  ["country", "country", "text", false],
  ["city", "city", "text", true],
  ["postalCode", "postalCode", "text", true],
  ["addressLine", "address", "text", true],
] as const;

export function CheckoutForm({
  locale,
  dict,
  defaults,
}: {
  locale: Locale;
  dict: Dictionary;
  defaults?: { customerName: string; email: string };
}) {
  const { lines, clear } = useCart();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [field, setField] = useState<CheckoutField | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<Extract<PromoCheck, { ok: true }> | null>(null);
  const [promoProblem, setPromoProblem] = useState<PromoProblem | null>(null);
  const [promoPending, setPromoPending] = useState(false);
  // A changed cart changes the discount: the code has to be applied again.
  const [promoCart, setPromoCart] = useState(lines);
  if (promoCart !== lines) {
    setPromoCart(lines);
    setPromo(null);
  }

  function applyCode() {
    if (!promoInput.trim()) return;
    setPromoPending(true);
    setPromoProblem(null);
    void checkPromoCode(locale, lines, promoInput)
      .then((result) => {
        if (result.ok) setPromo(result);
        else {
          setPromo(null);
          setPromoProblem(result.problem);
        }
      })
      .catch(() => setPromoProblem("unknown"))
      .finally(() => setPromoPending(false));
  }
  const [values, setValues] = useState({
    customerName: defaults?.customerName ?? "",
    email: defaults?.email ?? "",
    phone: "",
    country: "",
    city: "",
    postalCode: "",
    addressLine: "",
    company: "",
  });

  if (lines.length === 0) {
    return (
      <div>
        <p className="text-lg">{dict.cart.empty}</p>
        <div className="mt-8">
          <Button href={`/${locale}/shop`} tone="light">
            {dict.cart.toShop}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="relative grid max-w-xl gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        setField(null);
        void placeTestOrder({ locale, ...values, items: lines, promoCode: promo?.code })
          .then((result) => {
            if (!result.ok) {
              if (result.field === "promoCode") {
                setPromo(null);
                setPromoProblem(result.promo ?? "unknown");
              }
              setField(result.field);
              setPending(false);
              return;
            }
            clear();
            router.push(`/${locale}/order-confirmation/${result.id}`);
          })
          .catch(() => {
            setField("items");
            setPending(false);
          });
      }}
    >
      {fields.map(([key, labelKey, type, required]) => {
        const id = `checkout-${key}`;
        const error = field === key ? dict.checkout.errors[key] : null;
        return (
          <div key={key}>
            <label htmlFor={id} className="text-xs font-semibold uppercase tracking-[0.16em]">
              {dict.checkout[labelKey]}
              {required ? null : <span className="ml-2 normal-case tracking-normal text-text-dark/60">{dict.checkout.optional}</span>}
            </label>
            <input
              id={id}
              name={key}
              type={type}
              required={required}
              autoComplete={key === "customerName" ? "name" : key}
              value={values[key]}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
              placeholder={dict.checkout.example[key === "customerName" ? "name" : key === "addressLine" ? "address" : key]}
              className="mt-2 w-full border border-ink-800/15 bg-ivory-100 px-3 py-3 text-base outline-none placeholder:text-text-dark/40 focus-visible:border-ink-800"
            />
            {error ? (
              <p id={`${id}-error`} className="mt-2 text-sm text-chili">
                {error}
              </p>
            ) : null}
          </div>
        );
      })}
      <Honeypot id="checkout-company" value={values.company} onChange={(company) => setValues((current) => ({ ...current, company }))} />
      <div>
        <label htmlFor="checkout-promo" className="text-xs font-semibold uppercase tracking-[0.16em]">
          {dict.promo.label}
          <span className="ml-2 normal-case tracking-normal text-text-dark/60">{dict.checkout.optional}</span>
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="checkout-promo"
            name="promoCode"
            value={promoInput}
            maxLength={40}
            autoComplete="off"
            aria-invalid={promoProblem ? true : undefined}
            aria-describedby={promoProblem || promo ? "checkout-promo-status" : undefined}
            onChange={(event) => {
              setPromoInput(event.target.value);
              setPromoProblem(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyCode();
              }
            }}
            className="min-w-0 flex-1 border border-ink-800/15 bg-ivory-100 px-3 py-3 text-base uppercase outline-none placeholder:normal-case placeholder:text-text-dark/40 focus-visible:border-ink-800"
          />
          {promo ? (
            <button
              type="button"
              onClick={() => {
                setPromo(null);
                setPromoInput("");
              }}
              className="border border-ink-800/20 px-4 text-sm font-semibold"
            >
              {dict.promo.remove}
            </button>
          ) : (
            <button type="button" onClick={applyCode} disabled={promoPending} className="border border-ink-800/20 px-4 text-sm font-semibold disabled:opacity-50">
              {dict.promo.apply}
            </button>
          )}
        </div>
        <div id="checkout-promo-status" aria-live="polite">
          {promoProblem ? <p className="mt-2 text-sm text-chili">{dict.promo.problems[promoProblem]}</p> : null}
          {promo ? (
            <dl className="mt-3 grid gap-1 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt>{dict.promo.discount} ({promo.code})</dt>
                <dd>−{formatPrice(promo.discountMinor, locale, "")}</dd>
              </div>
              <div className="flex justify-between font-semibold">
                <dt>{dict.promo.totalAfter}</dt>
                <dd>{formatPrice(promo.totalMinor, locale, "")}</dd>
              </div>
            </dl>
          ) : null}
        </div>
      </div>
      {field === "items" || field === "limited" ? <p className="text-sm text-chili">{dict.checkout.errors[field]}</p> : null}
      <p className="text-sm leading-relaxed text-text-dark/80">{dict.cart.note}</p>
      <Button type="submit" tone="light" disabled={pending}>
        {pending ? dict.checkout.pending : dict.checkout.submit}
      </Button>
    </form>
  );
}
