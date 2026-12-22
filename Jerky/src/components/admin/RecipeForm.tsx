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
  const [meatType, setMeatType] = useState<MeatTypeName | "">(recipe?.meatType ?? "");
  // A saved recipe is mostly opened to read it, so on phones the save bar covers the screen only after an edit.
  const [edited, setEdited] = useState(!recipe);
  const summary = components.filter((row) => row.ingredientId || row.quantity.trim());
  const miniLabel = "block text-[11px] font-semibold text-linen/55 sm:sr-only";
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
    <form action={action} onChange={() => setEdited(true)} className="grid max-w-3xl gap-6">
      <input type="hidden" name="locale" value={locale} />
      {recipe ? <input type="hidden" name="id" value={recipe.id} /> : null}
      {message ? <p className="text-sm text-danger">{message}</p> : null}
      {saved ? <p className="text-sm text-linen">{dict.admin.saved}</p> : null}
      {/* Phones see everything the recipe needs first; the fields to edit it come below. */}
      {recipe && (meatType || summary.length > 0) ? (
        <section data-recipe-summary className="rounded-xl border border-linen/10 bg-linen/[0.03] px-3 py-2 sm:hidden">
          <h2 className="flex items-baseline justify-between gap-3 py-1 text-sm font-semibold text-linen">
            {copy.ingredients}
            {meatType ? <span className="font-normal text-linen/70">{copy.meats[meatType]}</span> : null}
          </h2>
          <ul className="divide-y divide-linen/10">
            {summary.map((row) => (
              <li key={row.id} className="flex items-baseline justify-between gap-3 py-1 text-[15px] leading-5 text-linen">
                <span className="min-w-0 break-words">{ingredients.find((item) => item.id === row.ingredientId)?.name ?? "—"}</span>
                <span className="shrink-0 font-medium tabular-nums">
                  {row.quantity.trim() || "—"} {copy.units[row.unit]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <label className="text-sm font-medium text-linen/70">
        {copy.title}
        <input name="title" required maxLength={160} defaultValue={recipe?.title ?? ""} placeholder={copy.example.title} className={fieldClass} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-linen/70">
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
        <label className="text-sm font-medium text-linen/70">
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
      {recipe ? <p className="text-sm text-linen/55">{copy.version} {recipe.versionNumber}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-linen/70">
          {copy.meat}
          <select name="meatType" required value={meatType} onChange={(event) => setMeatType(event.target.value as MeatTypeName | "")} className={fieldClass}>
            <option value="">{copy.choose}</option>
            {meatTypes.map((meat) => (
              <option key={meat} value={meat}>
                {copy.meats[meat]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-linen/70">
          {copy.hours}
          <input name="marinadeHours" inputMode="decimal" defaultValue={recipe?.marinadeHours ?? ""} placeholder={copy.example.hours} className={fieldClass} />
        </label>
      </div>

      <fieldset className="grid gap-3">
        <legend className="text-sm font-medium text-linen/70">{copy.marinade}</legend>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm normal-case tracking-normal text-linen/55">{copy.costHint}</p>
          <IngredientsMenu items={ingredients} dict={dict} onItemsChange={setIngredients} />
        </div>
        {/* Column names once on wide screens; on phones every field carries its own label. */}
        <div
          aria-hidden="true"
          className="hidden gap-2 text-[11px] font-semibold text-linen/55 sm:grid sm:grid-cols-[minmax(0,1.4fr)_110px_100px_140px_120px_72px]"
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
            const remove = () => {
              setEdited(true);
              setComponents((current) => (current.length === 1 ? [blankRow()] : current.filter((item) => item.id !== row.id)));
            };
            return (
              <li
                key={row.id}
                className="grid gap-3 rounded-xl border border-linen/10 bg-linen/[0.03] p-3 sm:grid-cols-[minmax(0,1.4fr)_110px_100px_140px_120px_72px] sm:items-end sm:gap-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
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
                    className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-linen/10 text-xl leading-none text-linen/70 sm:hidden"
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
                <p className="flex items-baseline justify-between gap-2 text-sm text-linen sm:block sm:self-end sm:px-1 sm:py-2">
                  <span className="text-[11px] font-semibold text-linen/55 sm:sr-only">{copy.lineCost}</span>
                  <span className="tabular-nums">{amount == null ? copy.costMissing : formatAmount(amount, locale)}</span>
                </p>
                <button type="button" onClick={remove} className="hidden self-end px-3 py-2 text-xs text-linen/70 sm:block">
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
            setEdited(true);
            setAddedId(row.id);
            setComponents((current) => [...current, row]);
          }}
          className="w-full rounded-xl border border-dashed border-linen/20 py-3 text-sm text-linen sm:w-fit sm:border-0 sm:py-0"
        >
          + {copy.addIngredient}
        </button>
        <p className="text-sm text-linen">
          {copy.recipeCost}: {formatAmount(cost.total, locale)}
          {cost.missing > 0 ? <span className="ml-3 text-linen/55">{copy.costMissing}</span> : null}
        </p>
      </fieldset>

      <label className="text-sm font-medium text-linen/70">
        {copy.notes}
        <textarea name="processPlan" rows={4} defaultValue={recipe?.processPlan ?? ""} placeholder={copy.example.process} className={fieldClass} />
      </label>

      <label className="text-sm font-medium text-linen/70">
        {dict.admin.photo}
        {recipe?.photoId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/private-media/${recipe.photoId}`} alt="" className="mt-3 w-full max-h-40 object-cover rounded-lg" />
        ) : null}
        <input
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={`${fieldClass} file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-linen`}
        />
      </label>

      {/* On phones the save buttons stay at the bottom of the screen with the running cost while the recipe is being edited. */}
      <div className={`${edited ? "sticky" : "static"} bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-linen/10 bg-graphite/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none max-sm:grid max-sm:grid-cols-2 max-sm:gap-2`}>
        <p className="col-span-2 text-sm tabular-nums text-linen sm:hidden">
          {copy.recipeCost}: {formatAmount(cost.total, locale)}
          {cost.missing > 0 ? <span className="ml-2 text-linen/55">{copy.costMissing}</span> : null}
        </p>
        <button name="mode" value="save" className={`rounded-lg bg-linen px-3 py-3 text-sm font-medium text-graphite sm:px-5 ${recipe ? "" : "max-sm:col-span-2"}`}>
          {dict.admin.save}
        </button>
        {recipe ? (
          <button name="mode" value="version" className="rounded-lg border border-linen/15 px-3 py-3 text-xs sm:px-5 font-semibold">
            {copy.saveVersion}
          </button>
        ) : null}
      </div>
    </form>
  );
}
