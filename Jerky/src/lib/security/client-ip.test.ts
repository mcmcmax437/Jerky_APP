import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIpFrom } from "./client-ip";

const from = (values: Record<string, string>) => clientIpFrom(new Headers(values));

test("X-Real-IP from nginx wins over a forged X-Forwarded-For", () => {
  assert.equal(from({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4, 203.0.113.7" }), "203.0.113.7");
});

test("only the last X-Forwarded-For entry is trusted", () => {
  assert.equal(from({ "x-forwarded-for": "1.2.3.4, 203.0.113.7" }), "203.0.113.7");
  assert.equal(from({ "x-forwarded-for": "203.0.113.7" }), "203.0.113.7");
});

test("missing or malformed values give null", () => {
  assert.equal(from({}), null);
  assert.equal(from({ "x-real-ip": "  " }), null);
  assert.equal(from({ "x-forwarded-for": "1.2.3.4, " }), null);
  assert.equal(from({ "x-real-ip": "x".repeat(81) }), null);
});
