"use server";

import { requireAdmin } from "@/features/auth/guards";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { packCount100g, remainderG, yieldPercent } from "@/features/costing/calculate";
import { convertUnitPrice, type Unit } from "@/features/costing/units";
import { recipePhotoIsInvalid, removeRecipePhoto, saveRecipePhoto } from "./recipe-photo";

const costCategories = [
  "MEAT",
  "INGREDIENT",
  "CONSUMABLE",
  "PACKAGING",
  "ELECTRICITY",
  "UTILITIES",
  "LABOR",
  "EQUIPMENT",
  "OTHER",
] as const;
const decisions = ["PASS", "REPEAT", "FAIL"] as const;
const scoreFields = ["taste", "texture", "aroma", "appearance", "saltBalance", "repeatability", "overall"] as const;

function localeFrom(formData: FormData): Locale {
  const value = String(formData.get("locale") ?? "pl");
  return isLocale(value) ? value : "pl";
}

function text(formData: FormData, name: string, max: number) {
  return String(formData.get(name) ?? "").trim().slice(0, max);
}

/** A non-negative decimal ("1,5" or "1.5"), null when empty, NaN when malformed. */
function decimal(formData: FormData, name: string): number | null {
  const value = String(formData.get(name) ?? "").trim().replace(",", ".");
  if (value === "") return null;
  return /^\d+(\.\d+)?$/.test(value) ? Number(value) : Number.NaN;
}

function grams(formData: FormData, name: string): number | null {
  const value = decimal(formData, name);
  if (value == null) return null;
  return Number.isFinite(value) && value <= 10_000_000 ? Math.round(value) : Number.NaN;
}

function day(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function bad(value: number | null) {
  return value != null && !Number.isFinite(value);
}

function batchUrl(locale: Locale, id: string, query = "saved=1") {
  return `/${locale}/admin/batches/${id}?${query}`;
}

async function nextCode(madeOn: Date) {
  const prefix = `B-${madeOn.toISOString().slice(0, 10).replaceAll("-", "")}-`;
  const count = await prisma.testBatch.count({ where: { code: { startsWith: prefix } } });
  return `${prefix}${String(count + 1).padStart(2, "0")}`;
}

/** The newest purchase price of each ingredient, per the unit the recipe uses. */
async function purchasePrices(lines: { ingredientId: string | null; unit: Unit }[]) {
  const prices = new Map<string, number>();
  for (const line of lines) {
    if (!line.ingredientId || prices.has(line.ingredientId)) continue;
    const purchases = await prisma.purchasedProduct.findMany({
      where: { ingredientId: line.ingredientId, unitPrice: { not: null }, unit: { not: null } },
      orderBy: { purchasedOn: "desc" },
      take: 5,
      select: { unitPrice: true, unit: true },
    });
    for (const purchase of purchases) {
      if (purchase.unitPrice == null || purchase.unit == null) continue;
      const price = convertUnitPrice(Number(purchase.unitPrice), purchase.unit, line.unit);
      if (price == null) continue;
      prices.set(line.ingredientId, Math.round(price * 10000) / 10000);
      break;
    }
  }
  return prices;
}

export async function createBatch(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const versionId = text(formData, "versionId", 40);
  const madeOn = day(text(formData, "madeOn", 10));
  const rawMeat = grams(formData, "rawMeatWeightG");
  const requestedCode = text(formData, "code", 40);
  if (!versionId || !madeOn || bad(rawMeat) || (requestedCode && !/^[\w.-]{1,40}$/.test(requestedCode))) {
    redirect(`/${locale}/admin/batches?error=fields`);
  }

  const version = await prisma.recipeVersion.findUnique({
    where: { id: versionId },
    include: { ingredients: { orderBy: { sortOrder: "asc" } } },
  });
  if (!version) redirect(`/${locale}/admin/batches?error=fields`);

  const prices = await purchasePrices(version.ingredients);
  const code = requestedCode || (await nextCode(madeOn));
  if (await prisma.testBatch.findUnique({ where: { code }, select: { id: true } })) {
    redirect(`/${locale}/admin/batches?error=code`);
  }

  const batch = await prisma.testBatch.create({
    data: {
      code,
      recipeVersionId: version.id,
      madeOn,
      rawMeatWeightG: rawMeat ?? version.rawMeatWeightG,
      sliceThicknessMm: version.sliceThicknessMm,
      marinadeHours: version.marinadeHours,
      equipment: version.equipment,
      usages: {
        create: version.ingredients.map((line) => ({
          ingredientId: line.ingredientId,
          name: line.name,
          plannedQty: line.quantity,
          actualQty: line.quantity,
          unit: line.unit,
          unitPrice: (line.ingredientId ? prices.get(line.ingredientId) : undefined) ?? line.plannedUnitPrice ?? 0,
          currency: line.currency,
        })),
      },
    },
    select: { id: true },
  });
  revalidatePath(`/${locale}/admin/batches`);
  redirect(batchUrl(locale, batch.id));
}

export async function updateBatchInfo(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  const madeOn = day(text(formData, "madeOn", 10));
  const rawMeat = grams(formData, "rawMeatWeightG");
  const thickness = decimal(formData, "sliceThicknessMm");
  const hours = decimal(formData, "marinadeHours");
  if (!id || !madeOn || bad(rawMeat) || bad(thickness) || bad(hours) || (thickness ?? 0) > 1000 || (hours ?? 0) > 10000) {
    redirect(batchUrl(locale, id, "error=fields"));
  }
  await prisma.testBatch.update({
    where: { id },
    data: {
      madeOn,
      rawMeatWeightG: rawMeat,
      sliceThicknessMm: thickness,
      marinadeHours: hours,
      equipment: text(formData, "equipment", 5000) || null,
      processLog: text(formData, "processLog", 20000) || null,
      deviationNotes: text(formData, "deviationNotes", 5000) || null,
    },
  });
  redirect(batchUrl(locale, id));
}

export async function updateBatchUsages(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  const usages = await prisma.batchIngredientUsage.findMany({ where: { testBatchId: id }, select: { id: true } });
  const updates: { id: string; actualQty: number; unitPrice: number }[] = [];
  for (const usage of usages) {
    const quantity = decimal(formData, `qty-${usage.id}`);
    const price = decimal(formData, `price-${usage.id}`);
    if (quantity == null || price == null || !Number.isFinite(quantity) || !Number.isFinite(price) || quantity > 1_000_000) {
      redirect(batchUrl(locale, id, "error=fields"));
    }
    updates.push({ id: usage.id, actualQty: Math.round(quantity * 1000) / 1000, unitPrice: Math.round(price * 10000) / 10000 });
  }
  await prisma.$transaction(
    updates.map((item) =>
      prisma.batchIngredientUsage.update({
        where: { id: item.id },
        data: { actualQty: item.actualQty, unitPrice: item.unitPrice },
      }),
    ),
  );
  redirect(batchUrl(locale, id));
}

export async function addBatchCost(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  const label = text(formData, "label", 160);
  const amount = decimal(formData, "amount");
  const category = costCategories.find((item) => item === formData.get("category"));
  if (!id || !label || !category || amount == null || !Number.isFinite(amount) || amount > 1_000_000) {
    redirect(batchUrl(locale, id, "error=fields"));
  }
  await prisma.batchCostLine.create({
    data: {
      testBatchId: id,
      category,
      label,
      amount: Math.round(amount * 100) / 100,
      direct: formData.get("direct") === "on",
      note: text(formData, "note", 500) || null,
    },
  });
  redirect(batchUrl(locale, id));
}

export async function removeBatchCost(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  await prisma.batchCostLine.deleteMany({ where: { id: text(formData, "lineId", 40), testBatchId: id } });
  redirect(batchUrl(locale, id));
}

export async function saveBatchOutput(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  const raw = grams(formData, "rawMeatWeightG");
  const finished = grams(formData, "finishedWeightG");
  const saleable = grams(formData, "saleableWeightG");
  const sample = grams(formData, "sampleWeightG") ?? 0;
  const waste = grams(formData, "wasteWeightG") ?? 0;
  if (
    raw == null ||
    finished == null ||
    saleable == null ||
    [raw, finished, saleable, sample, waste].some((value) => !Number.isFinite(value)) ||
    raw <= 0 ||
    saleable > finished
  ) {
    redirect(batchUrl(locale, id, "error=output"));
  }
  const data = {
    rawMeatWeightG: raw,
    finishedWeightG: finished,
    saleableWeightG: saleable,
    sampleWeightG: sample,
    wasteWeightG: waste,
    yieldPercent: Math.round((yieldPercent(finished, raw) ?? 0) * 100) / 100,
    saleablePackCount100g: packCount100g(saleable),
    remainderG: remainderG(saleable),
  };
  await prisma.batchOutput.upsert({ where: { testBatchId: id }, create: { testBatchId: id, ...data }, update: data });
  redirect(batchUrl(locale, id));
}

export async function saveBatchEvaluation(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  const decision = decisions.find((item) => item === formData.get("decision"));
  const scores: Record<string, number> = {};
  for (const field of scoreFields) {
    const value = Number(formData.get(field));
    if (!Number.isInteger(value) || value < 1 || value > 10) redirect(batchUrl(locale, id, "error=evaluation"));
    scores[field] = value;
  }
  const heatText = String(formData.get("heatBalance") ?? "");
  const heat = heatText === "" ? null : Number(heatText);
  if (!decision || (heat != null && (!Number.isInteger(heat) || heat < 1 || heat > 10))) {
    redirect(batchUrl(locale, id, "error=evaluation"));
  }
  const data = {
    taste: scores.taste,
    texture: scores.texture,
    aroma: scores.aroma,
    appearance: scores.appearance,
    saltBalance: scores.saltBalance,
    repeatability: scores.repeatability,
    overall: scores.overall,
    heatBalance: heat,
    wentWell: text(formData, "wentWell", 5000) || null,
    wentPoorly: text(formData, "wentPoorly", 5000) || null,
    nextChange: text(formData, "nextChange", 5000) || null,
    ownerNote: text(formData, "ownerNote", 5000) || null,
    decision,
  };
  await prisma.$transaction([
    prisma.batchEvaluation.upsert({ where: { testBatchId: id }, create: { testBatchId: id, ...data }, update: data }),
    prisma.testBatch.update({ where: { id }, data: { decision } }),
  ]);
  redirect(batchUrl(locale, id));
}

export async function addBatchPhoto(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0 || recipePhotoIsInvalid(file)) redirect(batchUrl(locale, id, "error=photo"));
  const batch = await prisma.testBatch.findUnique({ where: { id }, select: { id: true } });
  if (!batch) redirect(`/${locale}/admin/batches`);
  const upload = await saveRecipePhoto(file, "batches");
  if (!upload) redirect(batchUrl(locale, id, "error=photo"));
  await prisma.mediaAsset.create({
    data: {
      relativePath: upload.relativePath,
      mimeType: upload.mimeType,
      sizeBytes: upload.sizeBytes,
      caption: text(formData, "caption", 255) || null,
      category: "PROCESS",
      testBatchId: batch.id,
    },
  });
  redirect(batchUrl(locale, id));
}

export async function removeBatchPhoto(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  const asset = await prisma.mediaAsset.findFirst({
    where: { id: text(formData, "assetId", 40), testBatchId: id },
    select: { id: true, relativePath: true },
  });
  if (asset) {
    await prisma.mediaAsset.delete({ where: { id: asset.id } });
    await removeRecipePhoto(asset.relativePath);
  }
  redirect(batchUrl(locale, id));
}

export async function deleteBatch(formData: FormData) {
  await requireAdmin("/pl/admin/batches");
  const locale = localeFrom(formData);
  const id = text(formData, "id", 40);
  const assets = await prisma.mediaAsset.findMany({ where: { testBatchId: id }, select: { relativePath: true } });
  await prisma.$transaction([
    prisma.mediaAsset.deleteMany({ where: { testBatchId: id } }),
    prisma.testBatch.deleteMany({ where: { id } }),
  ]);
  for (const asset of assets) await removeRecipePhoto(asset.relativePath);
  revalidatePath(`/${locale}/admin/batches`);
  redirect(`/${locale}/admin/batches?deleted=1`);
}
