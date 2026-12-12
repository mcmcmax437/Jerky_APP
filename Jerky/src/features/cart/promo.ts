export type Promo = {
  percentOff: number | null;
  amountOffMinor: number | null;
  minSubtotalMinor: number | null;
  active: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  maxUses: number | null;
  uses: number;
};

export type PromoProblem = "unknown" | "inactive" | "expired" | "used" | "minimum" | "pending";

export type PromoResult = { ok: true; discountMinor: number } | { ok: false; problem: PromoProblem };

/** Codes are stored upper-case without spaces, so "summer 10" and "SUMMER10" match. */
export function normalizePromoCode(value: string): string {
  return value.replace(/\s+/g, "").toUpperCase().slice(0, 40);
}

/**
 * The discount a code gives on a subtotal. A percentage is rounded down to whole grosze;
 * a discount never exceeds the subtotal.
 */
export function applyPromo(promo: Promo | null, subtotalMinor: number | null, now: Date): PromoResult {
  if (!promo) return { ok: false, problem: "unknown" };
  if (!promo.active) return { ok: false, problem: "inactive" };
  if ((promo.startsAt && promo.startsAt > now) || (promo.endsAt && promo.endsAt < now)) return { ok: false, problem: "expired" };
  if (promo.maxUses != null && promo.uses >= promo.maxUses) return { ok: false, problem: "used" };
  if (subtotalMinor == null) return { ok: false, problem: "pending" };
  if (promo.minSubtotalMinor != null && subtotalMinor < promo.minSubtotalMinor) return { ok: false, problem: "minimum" };

  let discount = 0;
  if (promo.percentOff != null) discount = Math.floor((subtotalMinor * Math.min(Math.max(promo.percentOff, 0), 100)) / 100);
  else if (promo.amountOffMinor != null) discount = Math.max(promo.amountOffMinor, 0);
  return { ok: true, discountMinor: Math.min(discount, subtotalMinor) };
}
