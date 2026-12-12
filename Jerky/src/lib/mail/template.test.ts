import assert from "node:assert/strict";
import { test } from "node:test";
import { fill, headerSafe } from "./template";

test("fill replaces known placeholders and keeps unknown ones", () => {
  assert.equal(fill("Order {number} for {name}", { number: "T-1", name: "Anna" }), "Order T-1 for Anna");
  assert.equal(fill("{missing} stays", {}), "{missing} stays");
  assert.equal(fill("{n} of {n}", { n: 3 }), "3 of 3");
});

test("header values cannot start a new header line", () => {
  assert.equal(headerSafe("Order\r\nBcc: x@y.z"), "Order Bcc: x@y.z");
  assert.equal(headerSafe("x".repeat(300)).length, 200);
});
