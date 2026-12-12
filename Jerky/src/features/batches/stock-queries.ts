import { prisma } from "@/lib/db/prisma";
import { isLow, stockLevels } from "@/features/costing/stock";

/** Every ingredient with what was bought, used in batches and is left. */
export async function listStock() {
  const [ingredients, purchases, usages] = await Promise.all([
    prisma.ingredient.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true, minStock: true } }),
    prisma.purchasedProduct.findMany({
      where: { ingredientId: { not: null }, quantity: { not: null }, unit: { not: null } },
      select: { ingredientId: true, quantity: true, unit: true },
    }),
    prisma.batchIngredientUsage.findMany({
      where: { ingredientId: { not: null } },
      select: { ingredientId: true, actualQty: true, unit: true },
    }),
  ]);

  const levels = stockLevels(
    purchases.flatMap((row) =>
      row.ingredientId && row.quantity != null && row.unit
        ? [{ ingredientId: row.ingredientId, quantity: Number(row.quantity), unit: row.unit }]
        : [],
    ),
    usages.flatMap((row) => (row.ingredientId ? [{ ingredientId: row.ingredientId, quantity: Number(row.actualQty), unit: row.unit }] : [])),
  );

  return ingredients.map((ingredient) => {
    const minimum = ingredient.minStock == null ? null : Number(ingredient.minStock);
    const own = levels.get(ingredient.id) ?? [];
    return { id: ingredient.id, name: ingredient.name, minimum, levels: own, low: isLow(own, minimum) };
  });
}

export async function listLowStock() {
  return (await listStock()).filter((row) => row.low);
}
