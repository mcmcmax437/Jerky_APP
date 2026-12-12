export type Unit = "G" | "KG" | "ML" | "L" | "PCS";
export type UnitFamily = "mass" | "volume" | "count";

/** How many base units (g, ml, pcs) one unit holds. */
const toBase: Record<Unit, number> = { G: 1, KG: 1000, ML: 1, L: 1000, PCS: 1 };
const family: Record<Unit, UnitFamily> = { G: "mass", KG: "mass", ML: "volume", L: "volume", PCS: "count" };
export const baseUnit: Record<UnitFamily, Unit> = { mass: "G", volume: "ML", count: "PCS" };

export function unitFamily(unit: Unit): UnitFamily {
  return family[unit];
}

/** A quantity in another unit of the same family, or null when the units do not match (kg → pcs). */
export function convertQuantity(quantity: number, from: Unit, to: Unit): number | null {
  if (family[from] !== family[to]) return null;
  return (quantity * toBase[from]) / toBase[to];
}

/** A price per `from` unit as a price per `to` unit: 40 PLN/kg is 0.04 PLN/g. */
export function convertUnitPrice(price: number, from: Unit, to: Unit): number | null {
  if (family[from] !== family[to]) return null;
  return (price * toBase[to]) / toBase[from];
}

export function toBaseQuantity(quantity: number, unit: Unit): { family: UnitFamily; quantity: number } {
  return { family: family[unit], quantity: quantity * toBase[unit] };
}
