import assert from "node:assert/strict";
import { test } from "node:test";
import { batchSummary, marginPercent, priceForMargin } from "./batch";
import { convertQuantity, convertUnitPrice, toBaseQuantity } from "./units";

test("units convert inside one family and refuse across families", () => {
  assert.equal(convertQuantity(1.5, "KG", "G"), 1500);
  assert.equal(convertQuantity(250, "ML", "L"), 0.25);
  assert.equal(convertQuantity(2, "KG", "PCS"), null);
  assert.equal(convertUnitPrice(40, "KG", "G"), 0.04);
  assert.equal(convertUnitPrice(0.04, "G", "KG"), 40);
  assert.equal(convertUnitPrice(5, "L", "PCS"), null);
  assert.deepEqual(toBaseQuantity(2, "L"), { family: "volume", quantity: 2000 });
});

test("batch summary adds ingredients to direct and extended costs", () => {
  const summary = batchSummary(
    [
      { actualQty: 1000, unitPrice: 0.05 },
      { actualQty: 20, unitPrice: 0.01 },
    ],
    [
      { amount: 3, included: true, direct: true },
      { amount: 20, included: true, direct: false },
      { amount: 100, included: false, direct: true },
    ],
    { rawMeatWeightG: 1000, finishedWeightG: 420, saleableWeightG: 410 },
  );
  assert.equal(summary.ingredientCost, 50.2);
  assert.equal(summary.directCost, 53.2);
  assert.equal(summary.extendedCost, 73.2);
  assert.equal(summary.yieldPercent, 42);
  assert.equal(summary.packs, 4);
  assert.equal(summary.remainderG, 10);
  assert.equal(summary.directPerPack, 13.3);
  assert.equal(summary.extendedPerPack, 18.3);
});

test("a batch without output has no per-pack cost", () => {
  const summary = batchSummary([{ actualQty: 10, unitPrice: 1 }], [], null);
  assert.equal(summary.packs, 0);
  assert.equal(summary.directPerPack, null);
  assert.equal(summary.yieldPercent, null);
});

test("price and margin are inverse of each other", () => {
  assert.equal(priceForMargin(10, 60), 25);
  assert.equal(marginPercent(10, 25), 60);
  assert.equal(priceForMargin(10, 100), null);
  assert.equal(marginPercent(10, 0), null);
});

test("stock is bought minus used, per unit family", async () => {
  const { stockLevels, isLow } = await import("./stock");
  const levels = stockLevels(
    [
      { ingredientId: "beef", quantity: 2, unit: "KG" },
      { ingredientId: "beef", quantity: 500, unit: "G" },
      { ingredientId: "salt", quantity: 1, unit: "KG" },
      { ingredientId: "jar", quantity: 10, unit: "PCS" },
    ],
    [
      { ingredientId: "beef", quantity: 1000, unit: "G" },
      { ingredientId: "salt", quantity: 20, unit: "G" },
      { ingredientId: "salt", quantity: 2, unit: "PCS" },
    ],
  );
  assert.deepEqual(levels.get("beef"), [{ family: "mass", unit: "G", bought: 2500, used: 1000, left: 1500 }]);
  assert.equal(levels.get("salt")?.length, 2);
  assert.equal(levels.get("salt")?.[0].left, 980);
  assert.equal(levels.get("salt")?.[1].left, -2);
  assert.equal(isLow(levels.get("beef"), 1500), true);
  assert.equal(isLow(levels.get("beef"), 1000), false);
  assert.equal(isLow(levels.get("beef"), null), false);
  assert.equal(isLow(undefined, 0), true);
});
