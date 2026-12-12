import { prisma } from "@/lib/db/prisma";
import { batchSummary } from "@/features/costing/batch";

function summaryOf(batch: {
  usages: { actualQty: { toString(): string }; unitPrice: { toString(): string } }[];
  costLines: { amount: { toString(): string }; included: boolean; direct: boolean }[];
  output: { rawMeatWeightG: number; finishedWeightG: number; saleableWeightG: number } | null;
}) {
  return batchSummary(
    batch.usages.map((line) => ({ actualQty: Number(line.actualQty), unitPrice: Number(line.unitPrice) })),
    batch.costLines.map((line) => ({ amount: Number(line.amount), included: line.included, direct: line.direct })),
    batch.output,
  );
}

export async function listBatches() {
  const batches = await prisma.testBatch.findMany({
    orderBy: [{ madeOn: "desc" }, { code: "desc" }],
    include: {
      recipeVersion: { select: { versionNumber: true, recipe: { select: { id: true, title: true } } } },
      usages: { select: { actualQty: true, unitPrice: true } },
      costLines: { select: { amount: true, included: true, direct: true } },
      output: { select: { rawMeatWeightG: true, finishedWeightG: true, saleableWeightG: true } },
      evaluation: { select: { overall: true } },
    },
  });
  return batches.map((batch) => ({ ...batch, summary: summaryOf(batch) }));
}

/** The newest version of every recipe that is not archived: a new batch starts from one of them. */
export async function listBatchVersions() {
  const recipes = await prisma.recipe.findMany({
    where: { status: { not: "ARCHIVED" } },
    orderBy: { title: "asc" },
    select: {
      title: true,
      versions: { orderBy: { versionNumber: "desc" }, take: 1, select: { id: true, versionNumber: true, rawMeatWeightG: true } },
    },
  });
  return recipes.flatMap((recipe) =>
    recipe.versions.map((version) => ({
      id: version.id,
      label: `${recipe.title} · v${version.versionNumber}`,
      rawMeatWeightG: version.rawMeatWeightG,
    })),
  );
}

export async function getBatch(id: string) {
  const batch = await prisma.testBatch.findUnique({
    where: { id },
    include: {
      recipeVersion: { select: { versionNumber: true, recipe: { select: { id: true, title: true } } } },
      usages: { orderBy: { name: "asc" } },
      costLines: { orderBy: { category: "asc" } },
      output: true,
      evaluation: true,
      assets: { orderBy: { createdAt: "asc" }, select: { id: true, caption: true } },
    },
  });
  return batch ? { ...batch, summary: summaryOf(batch) } : null;
}

/**
 * Cost of one 100 g pack from the newest batch marked PASS for a product,
 * or null while no such batch has an output.
 */
export async function latestPassCost(productId: string) {
  const batch = await prisma.testBatch.findFirst({
    where: { decision: "PASS", output: { isNot: null }, recipeVersion: { recipe: { productId } } },
    orderBy: { madeOn: "desc" },
    include: {
      usages: { select: { actualQty: true, unitPrice: true } },
      costLines: { select: { amount: true, included: true, direct: true } },
      output: { select: { rawMeatWeightG: true, finishedWeightG: true, saleableWeightG: true } },
    },
  });
  if (!batch) return null;
  return { id: batch.id, code: batch.code, madeOn: batch.madeOn, summary: summaryOf(batch) };
}
