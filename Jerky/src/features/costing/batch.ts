import { costPer100gPack, lineCost, packCount100g, remainderG, sumCosts, yieldPercent, type CostLine } from "./calculate";

export type UsageLine = { actualQty: number; unitPrice: number };

export type OutputWeights = {
  rawMeatWeightG: number;
  finishedWeightG: number;
  saleableWeightG: number;
};

export type BatchSummary = {
  ingredientCost: number;
  directCost: number;
  extendedCost: number;
  yieldPercent: number | null;
  packs: number;
  remainderG: number;
  directPerPack: number | null;
  extendedPerPack: number | null;
};

function money(value: number) {
  return Math.round(value * 100) / 100;
}

/**
 * The full cost of one test batch. Ingredients always count as direct cost;
 * cost lines marked as not direct (labour, equipment) count only in the extended total.
 */
export function batchSummary(usages: UsageLine[], costLines: CostLine[], output: OutputWeights | null): BatchSummary {
  const ingredientCost = money(usages.reduce((sum, line) => sum + (lineCost(line.actualQty, line.unitPrice) ?? 0), 0));
  const directCost = money(ingredientCost + sumCosts(costLines, "direct"));
  const extendedCost = money(ingredientCost + sumCosts(costLines, "extended"));
  const packs = output ? packCount100g(output.saleableWeightG) : 0;
  const perPack = (total: number) => {
    const value = costPer100gPack(total, packs);
    return value == null ? null : money(value);
  };

  return {
    ingredientCost,
    directCost,
    extendedCost,
    yieldPercent: output ? yieldPercent(output.finishedWeightG, output.rawMeatWeightG) : null,
    packs,
    remainderG: output ? remainderG(output.saleableWeightG) : 0,
    directPerPack: perPack(directCost),
    extendedPerPack: perPack(extendedCost),
  };
}

/** Price that leaves `marginPercent` of the price as margin: cost 10, margin 60 % → 25. */
export function priceForMargin(cost: number, marginPercent: number): number | null {
  if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(marginPercent) || marginPercent < 0 || marginPercent >= 100) {
    return null;
  }
  return money(cost / (1 - marginPercent / 100));
}

/** Margin as a share of the price, in percent. */
export function marginPercent(cost: number, price: number): number | null {
  if (!Number.isFinite(cost) || !Number.isFinite(price) || price <= 0) return null;
  return Math.round(((price - cost) / price) * 1000) / 10;
}
