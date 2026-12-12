"use client";

import { useState } from "react";
import { IngredientsMenu } from "@/components/admin/IngredientsMenu";
import { lineCost, recipeCost } from "@/features/costing/calculate";
import { meatTypes, recipeUnits, type MeatTypeName, type RecipeUnit } from "@/features/admin/recipe";
import { formatAmount } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";
import { fieldClass } from "@/components/admin/ui";

type ComponentFields = { ingredientId: string; quantity: string; unit: RecipeUnit; unitPrice: string };
type ComponentRow = ComponentFields & { id: string };

function blankRow(): ComponentRow {
  return { id: crypto.randomUUID(), ingredientId: "", quantity: "", unit: "G", unitPrice: "" };
}

function parseAmount(value: string) {
  const text = value.trim().replace(",", ".");
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

export function RecipeForm({
  locale,
  dict,
  action,
  error,
  saved,
  products,
  ingredients: initialIngredients,
  recipe,
}: {
  locale: Locale;
  dict: Dictionary;
  action: (formData: FormData) => void | Promise<void>;
  error?: string;
  saved?: boolean;
  products: { id: string; name: string }[];
  ingredients: { id: string; name: string }[];
  recipe?: {
    id: string;
    title: string;
    status: string;
    productId: string | null;
    versionNumber: number;
    meatType: MeatTypeName | "";
    marinadeHours: string;
    processPlan: string;
    photoId: string | null;
    components: ComponentFields[];
  };
}) {
  const copy = dict.admin.terminal.recipe;
  const [components, setComponents] = useState<ComponentRow[]>(() =>
    recipe?.components.length ? recipe.components.map((row) => ({ ...row, id: crypto.randomUUID() })) : [blankRow()],
  );
  const [ingredients, setIngredients] = useState(initialIngredients);
  const [addedId, setAddedId] = useState<string | null>(null);
  const miniLabel = "block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9c9186] sm:sr-only";
  const cost = recipeCost(
    components
      .filter((row) => row.ingredientId.trim() || row.quantity.trim())
      .map((row) => ({
        quantity: parseAmount(row.quantity) ?? 0,
        unitPrice: parseAmount(row.unitPrice),
      })),
  );
  const message =
    error === "recipe" ? dict.admin.errors.recipe : error === "used" ? copy.used : error === "photo" ? dict.admin.errors.photo : null;

  return (
    <form action={action} className="grid max-w-3xl gap-6">
      <input type="hidden" name="locale" value={locale} />
      {recipe ? <input type="hidden" name="id" value={recipe.id} /> : null}
      {message ? <p className="text-sm text-chili">{message}</p> : null}
      {saved ? <p className="text-sm text-emerald-300">{dict.admin.saved}</p> : null}
      <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]">
        {copy.title}
        <input name="title" required maxLength={160} defaultValue={recipe?.title ?? ""} placeholder={copy.example.title} className={fieldClass} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]">
          {copy.product}
          <select name="productId" defaultValue={recipe?.productId ?? ""} className={fieldClass}>
            <option value="">{copy.none}</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]">
          {dict.admin.status}
          <select name="status" defaultValue={recipe?.status ?? "DRAFT"} className={fieldClass}>
            {(["DRAFT", "TESTING", "APPROVED", "ARCHIVED"] as const).map((status) => (
              <option key={status} value={status}>
                {dict.admin.terminal.recipeStatuses[status]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {recipe ? <p className="text-sm text-[#9c9186]">{copy.version} {recipe.versionNumber}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]">
          {copy.meat}
          <select name="meatType" required defaultValue={recipe?.meatType ?? ""} className={fieldClass}>
            <option value="">{copy.choose}</option>
            {meatTypes.map((meat) => (
              <option key={meat} value={meat}>
                {copy.meats[meat]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]">
          {copy.hours}
          <input name="marinadeHours" inputMode="decimal" defaultValue={recipe?.marinadeHours ?? ""} placeholder={copy.example.hours} className={fieldClass} />
        </label>
      </div>

      <fieldset className="grid gap-3">
        <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]">{copy.marinade}</legend>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm normal-case tracking-normal text-[#9c9186]">{copy.costHint}</p>
          <IngredientsMenu items={ingredients} dict={dict} onItemsChange={setIngredients} />
        </div>
        {/* Column names once on wide screens; on phones every field carries its own label. */}
        <div
          aria-hidden="true"
          className="hidden gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9c9186] sm:grid sm:grid-cols-[minmax(0,1.4fr)_110px_100px_140px_120px_72px]"
        >
          <span>{copy.ingredientName}</span>
          <span>{copy.quantity}</span>
          <span>{copy.unit}</span>
          <span>{copy.unitPrice}</span>
          <span>{copy.lineCost}</span>
          <span />
        </div>
        <ol className="rise grid gap-3">
          {components.map((row, index) => {
            const amount = lineCost(parseAmount(row.quantity) ?? Number.NaN, parseAmount(row.unitPrice));
            const update = (patch: Partial<ComponentFields>) =>
              setComponents((current) => current.map((item) => (item.id === row.id ? { ...item, ...patch } : item)));
            const remove = () => setComponents((current) => (current.length === 1 ? [blankRow()] : current.filter((item) => item.id !== row.id)));
            return (
              <li
                key={row.id}
                className="grid gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-[minmax(0,1.4fr)_110px_100px_140px_120px_72px] sm:items-end sm:gap-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
              >
                <div className="flex items-end gap-2 sm:contents">
                  <label className="min-w-0 flex-1">
                    <span className={miniLabel}>
                      {index + 1}. {copy.ingredientName}
                    </span>
                    <select
                      name="componentIngredient"
                      value={row.ingredientId}
                      autoFocus={row.id === addedId}
                      onChange={(event) => update({ ingredientId: event.target.value })}
                      className={fieldClass}
                    >
                      <option value="">{copy.choose}</option>
                      {ingredients.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={remove}
                    aria-label={`${copy.removeLine}: ${index + 1}`}
                    className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-white/10 text-xl leading-none text-[#b7aa9d] sm:hidden"
                  >
                    ×
                  </button>
                </div>
                <div className="grid grid-cols-[1fr_0.9fr_1.1fr] items-end gap-2 sm:contents">
                  <label className="min-w-0">
                    <span className={miniLabel}>{copy.quantity}</span>
                    <input
                      name="componentQty"
                      inputMode="decimal"
                      placeholder={copy.example.quantity}
                      value={row.quantity}
                      onChange={(event) => update({ quantity: event.target.value })}
                      className={fieldClass}
                    />
                  </label>
                  <label className="min-w-0">
                    <span className={miniLabel}>{copy.unit}</span>
                    <select
                      name="componentUnit"
                      value={row.unit}
                      onChange={(event) => update({ unit: event.target.value as RecipeUnit })}
                      className={fieldClass}
                    >
                      {recipeUnits.map((unit) => (
                        <option key={unit} value={unit}>
                          {copy.units[unit]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="min-w-0">
                    <span className={miniLabel}>{copy.unitPrice}</span>
                    <input
                      name="componentPrice"
                      inputMode="decimal"
                      placeholder={copy.example.price}
                      value={row.unitPrice}
                      onChange={(event) => update({ unitPrice: event.target.value })}
                      className={fieldClass}
                    />
                  </label>
                </div>
                <p className="flex items-baseline justify-between gap-2 text-sm text-[#e7d3bc] sm:block sm:self-end sm:px-1 sm:py-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9c9186] sm:sr-only">{copy.lineCost}</span>
                  <span className="tabular-nums">{amount == null ? copy.costMissing : formatAmount(amount, locale)}</span>
                </p>
                <button type="button" onClick={remove} className="hidden self-end px-3 py-2 text-xs text-[#b7aa9d] sm:block">
                  {copy.removeLine}
                </button>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          onClick={() => {
            const row = blankRow();
            setAddedId(row.id);
            setComponents((current) => [...current, row]);
          }}
          className="w-full rounded-xl border border-dashed border-white/20 py-3 text-sm text-[#e7d3bc] sm:w-fit sm:border-0 sm:py-0"
        >
          + {copy.addIngredient}
        </button>
        <p className="text-sm text-[#f3efe6]">
          {copy.recipeCost}: {formatAmount(cost.total, locale)}
          {cost.missing > 0 ? <span className="ml-3 text-[#9c9186]">{copy.costMissing}</span> : null}
        </p>
      </fieldset>

      <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]">
        {copy.notes}
        <textarea name="processPlan" rows={4} defaultValue={recipe?.processPlan ?? ""} placeholder={copy.example.process} className={fieldClass} />
      </label>

      <label className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]">
        {dict.admin.photo}
        {recipe?.photoId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/private-media/${recipe.photoId}`} alt="" className="mt-3 w-full max-h-40 object-cover rounded-lg" />
        ) : null}
        <input
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={`${fieldClass} file:mr-3 file:border-0 file:bg-transparent file:text-xs file:uppercase file:tracking-[0.14em] file:text-[#e7d3bc]`}
        />
      </label>

      {/* On phones the save buttons stay at the bottom of the screen with the running cost. */}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-white/10 bg-[#100e0c]/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none max-sm:grid max-sm:grid-cols-2 max-sm:gap-2">
        <p className="col-span-2 text-sm tabular-nums text-[#e7d3bc] sm:hidden">
          {copy.recipeCost}: {formatAmount(cost.total, locale)}
          {cost.missing > 0 ? <span className="ml-2 text-[#9c9186]">{copy.costMissing}</span> : null}
        </p>
        <button name="mode" value="save" className={`rounded-lg bg-[#e7d3bc] px-3 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#1a1612] sm:px-5 ${recipe ? "" : "max-sm:col-span-2"}`}>
          {dict.admin.save}
        </button>
        {recipe ? (
          <button name="mode" value="version" className="rounded-lg border border-white/15 px-3 py-3 text-xs sm:px-5 font-semibold uppercase tracking-[0.16em]">
            {copy.saveVersion}
          </button>
        ) : null}
      </div>
    </form>
  );
}
