import assert from "node:assert/strict";
import { test } from "node:test";
import { applyPromo, normalizePromoCode, type Promo } from "./promo";

const now = new Date("2026-12-12T12:00:00Z");
const base: Promo = {
  percentOff: 10,
  amountOffMinor: null,
  minSubtotalMinor: null,
  active: true,
  startsAt: null,
  endsAt: null,
  maxUses: null,
  uses: 0,
};

test("codes are compared without spaces and case", () => {
  assert.equal(normalizePromoCode(" summer 10 "), "SUMMER10");
});

test("a percentage is rounded down and an amount is capped by the subtotal", () => {
  assert.deepEqual(applyPromo(base, 4999, now), { ok: true, discountMinor: 499 });
  assert.deepEqual(applyPromo({ ...base, percentOff: null, amountOffMinor: 1000 }, 700, now), { ok: true, discountMinor: 700 });
});

test("inactive, expired, used up and too small orders are refused", () => {
  assert.deepEqual(applyPromo(null, 1000, now), { ok: false, problem: "unknown" });
  assert.deepEqual(applyPromo({ ...base, active: false }, 1000, now), { ok: false, problem: "inactive" });
  assert.deepEqual(applyPromo({ ...base, endsAt: new Date("2026-12-01") }, 1000, now), { ok: false, problem: "expired" });
  assert.deepEqual(applyPromo({ ...base, startsAt: new Date("2027-01-01") }, 1000, now), { ok: false, problem: "expired" });
  assert.deepEqual(applyPromo({ ...base, maxUses: 3, uses: 3 }, 1000, now), { ok: false, problem: "used" });
  assert.deepEqual(applyPromo({ ...base, minSubtotalMinor: 5000 }, 4999, now), { ok: false, problem: "minimum" });
  assert.deepEqual(applyPromo(base, null, now), { ok: false, problem: "pending" });
});
