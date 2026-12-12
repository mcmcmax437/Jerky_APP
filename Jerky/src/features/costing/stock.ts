import { baseUnit, toBaseQuantity, type Unit, type UnitFamily } from "./units";

export type StockMove = { ingredientId: string; quantity: number; unit: Unit };

export type StockLevel = {
  family: UnitFamily;
  /** Unit the amounts below are in: g, ml or pcs. */
  unit: Unit;
  bought: number;
  used: number;
  left: number;
};

/**
 * What is left of each ingredient: everything bought minus everything used in batches,
 * summed in base units (g, ml, pcs). An ingredient bought both by weight and by the piece
 * gets one level per family, because those cannot be added together.
 */
export function stockLevels(purchases: StockMove[], usages: StockMove[]): Map<string, StockLevel[]> {
  const totals = new Map<string, Map<UnitFamily, { bought: number; used: number }>>();
  const add = (move: StockMove, key: "bought" | "used") => {
    if (!Number.isFinite(move.quantity) || move.quantity < 0) return;
    const { family, quantity } = toBaseQuantity(move.quantity, move.unit);
    const byFamily = totals.get(move.ingredientId) ?? new Map();
    const row = byFamily.get(family) ?? { bought: 0, used: 0 };
    row[key] += quantity;
    byFamily.set(family, row);
    totals.set(move.ingredientId, byFamily);
  };
  for (const move of purchases) add(move, "bought");
  for (const move of usages) add(move, "used");

  const round = (value: number) => Math.round(value * 1000) / 1000;
  const result = new Map<string, StockLevel[]>();
  for (const [id, byFamily] of totals) {
    result.set(
      id,
      [...byFamily].map(([family, row]) => ({
        family,
        unit: baseUnit[family],
        bought: round(row.bought),
        used: round(row.used),
        left: round(row.bought - row.used),
      })),
    );
  }
  return result;
}

/** True when the main level of an ingredient is at or below its minimum. */
export function isLow(levels: StockLevel[] | undefined, minimum: number | null): boolean {
  if (minimum == null) return false;
  const main = levels?.[0];
  return (main?.left ?? 0) <= minimum;
}
