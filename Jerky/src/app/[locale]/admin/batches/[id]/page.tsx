import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPage } from "@/components/admin/AdminPage";
import { DeleteRecipeButton } from "@/components/admin/DeleteRecipeButton";
import { Notice, Panel, Stat, buttonClass, fieldClass, labelClass, quietButtonClass, tableHeadClass } from "@/components/admin/ui";
import {
  addBatchCost,
  addBatchPhoto,
  deleteBatch,
  removeBatchCost,
  removeBatchPhoto,
  saveBatchEvaluation,
  saveBatchOutput,
  updateBatchInfo,
  updateBatchUsages,
} from "@/features/admin/batch-actions";
import { getBatch } from "@/features/batches/queries";
import { lineCost } from "@/features/costing/calculate";
import { formatAmount, formatPercent } from "@/lib/format";
import { readLocale } from "@/lib/i18n/request";

const costCategories = ["MEAT", "INGREDIENT", "CONSUMABLE", "PACKAGING", "ELECTRICITY", "UTILITIES", "LABOR", "EQUIPMENT", "OTHER"] as const;
const scoreFields = ["taste", "texture", "aroma", "appearance", "saltBalance", "heatBalance", "repeatability", "overall"] as const;

function plain(value: { toString(): string } | null | undefined) {
  if (value == null) return "";
  return value.toString().replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const { dict } = await readLocale(Promise.resolve({ locale }));
  const batch = await getBatch(id);
  return { title: batch ? `${batch.code} · ${dict.admin.terminal.batches}` : dict.admin.terminal.batches };
}

export default async function AdminBatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { locale: localeParam, id } = await params;
  const { locale, dict } = await readLocale(Promise.resolve({ locale: localeParam }));
  const query = await searchParams;
  const batch = await getBatch(id);
  if (!batch) notFound();

  const copy = dict.batch;
  const units = dict.admin.terminal.recipe.units;
  const { summary, output, evaluation } = batch;
  const money = (value: number | null) => (value == null ? "—" : formatAmount(value, locale));
  const errorKey = query.error as keyof typeof copy.errors | undefined;
  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="id" value={batch.id} />
    </>
  );

  return (
    <AdminPage
      title={batch.code}
      lede={`${batch.recipeVersion.recipe.title} · v${batch.recipeVersion.versionNumber}`}
      back={{ href: `/${locale}/admin/batches`, label: copy.back }}
      action={<DeleteRecipeButton action={deleteBatch} id={batch.id} locale={locale} label={copy.delete} confirmLabel={copy.deleteConfirm} />}
    >
      {query.saved ? <Notice tone="ok">{dict.admin.saved}</Notice> : null}
      {errorKey && errorKey in copy.errors ? <Notice tone="error">{copy.errors[errorKey]}</Notice> : null}

      <Panel title={copy.summary} hint={output ? undefined : copy.noOutput}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label={copy.ingredientCost} value={money(summary.ingredientCost)} />
          <Stat label={copy.directCost} value={money(summary.directCost)} />
          <Stat label={copy.extendedCost} value={money(summary.extendedCost)} />
          <Stat label={copy.yield} value={summary.yieldPercent == null ? "—" : formatPercent(summary.yieldPercent, locale)} />
          <Stat label={copy.packs} value={output ? summary.packs : "—"} />
          <Stat label={copy.remainder} value={output ? `${summary.remainderG} ${units.G}` : "—"} />
          <Stat label={copy.perPackDirect} value={money(summary.directPerPack)} />
          <Stat label={copy.perPackExtended} value={money(summary.extendedPerPack)} />
        </div>
      </Panel>

      <Panel title={copy.info}>
        <form action={updateBatchInfo} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {hidden}
          <label className={labelClass}>
            {copy.madeOn}
            <input name="madeOn" type="date" required defaultValue={batch.madeOn.toISOString().slice(0, 10)} className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.rawMeat}
            <input name="rawMeatWeightG" inputMode="numeric" defaultValue={batch.rawMeatWeightG ?? ""} className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.thickness}
            <input name="sliceThicknessMm" inputMode="decimal" defaultValue={plain(batch.sliceThicknessMm)} className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.hours}
            <input name="marinadeHours" inputMode="decimal" defaultValue={plain(batch.marinadeHours)} className={fieldClass} />
          </label>
          <label className={`${labelClass} sm:col-span-2 lg:col-span-4`}>
            {copy.equipment}
            <input name="equipment" maxLength={5000} defaultValue={batch.equipment ?? ""} className={fieldClass} />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            {copy.processLog}
            <textarea name="processLog" rows={4} maxLength={20000} defaultValue={batch.processLog ?? ""} className={fieldClass} />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            {copy.deviations}
            <textarea name="deviationNotes" rows={4} maxLength={5000} defaultValue={batch.deviationNotes ?? ""} className={fieldClass} />
          </label>
          <button type="submit" className={buttonClass}>
            {copy.save}
          </button>
        </form>
      </Panel>

      <Panel title={copy.ingredients} hint={copy.ingredientsHint}>
        {batch.usages.length === 0 ? (
          <p className="text-sm text-[#b7aa9d]">{copy.noIngredients}</p>
        ) : (
          <form action={updateBatchUsages} className="grid gap-4">
            {hidden}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass}>
                  <tr>
                    <th className="py-2 pr-4 font-medium">{dict.admin.terminal.recipe.ingredientName}</th>
                    <th className="py-2 pr-4 font-medium">{copy.planned}</th>
                    <th className="py-2 pr-4 font-medium">{copy.actual}</th>
                    <th className="py-2 pr-4 font-medium">{copy.unitPrice}</th>
                    <th className="py-2 font-medium">{copy.amount}</th>
                  </tr>
                </thead>
                <tbody>
                  {batch.usages.map((usage) => (
                    <tr key={usage.id} className="border-t border-white/10">
                      <td className="py-2 pr-4">{usage.name}</td>
                      <td className="py-2 pr-4 tabular-nums text-[#b7aa9d]">
                        {usage.plannedQty == null ? "—" : `${plain(usage.plannedQty)} ${units[usage.unit]}`}
                      </td>
                      <td className="py-2 pr-4">
                        <div className="flex items-center gap-2">
                          <input
                            name={`qty-${usage.id}`}
                            required
                            inputMode="decimal"
                            defaultValue={plain(usage.actualQty)}
                            aria-label={`${usage.name}: ${copy.actual}`}
                            className={`${fieldClass} mt-0 w-28`}
                          />
                          <span className="text-[#9c9186]">{units[usage.unit]}</span>
                        </div>
                      </td>
                      <td className="py-2 pr-4">
                        <input
                          name={`price-${usage.id}`}
                          required
                          inputMode="decimal"
                          defaultValue={plain(usage.unitPrice)}
                          aria-label={`${usage.name}: ${copy.unitPrice}`}
                          className={`${fieldClass} mt-0 w-28`}
                        />
                      </td>
                      <td className="py-2 tabular-nums">{money(lineCost(Number(usage.actualQty), Number(usage.unitPrice)))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="submit" className={buttonClass}>
              {copy.save}
            </button>
          </form>
        )}
      </Panel>

      <Panel title={copy.costs} hint={copy.costsHint}>
        {batch.costLines.length === 0 ? <p className="text-sm text-[#b7aa9d]">{copy.noCosts}</p> : null}
        {batch.costLines.length > 0 ? (
          <ul className="grid gap-2 text-sm">
            {batch.costLines.map((line) => (
              <li key={line.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2">
                <span>
                  <span className="text-[#9c9186]">{copy.categories[line.category]}</span> · {line.label}
                  {line.direct ? null : <span className="ml-2 text-xs text-[#9c9186]">({copy.extendedCost})</span>}
                </span>
                <span className="flex items-center gap-4">
                  <span className="tabular-nums">{money(Number(line.amount))}</span>
                  <form action={removeBatchCost}>
                    {hidden}
                    <input type="hidden" name="lineId" value={line.id} />
                    <button type="submit" className={quietButtonClass}>
                      {copy.remove}
                    </button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <form action={addBatchCost} className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)_140px_auto_auto] sm:items-end">
          {hidden}
          <label className={labelClass}>
            {copy.category}
            <select name="category" required className={fieldClass} defaultValue="ELECTRICITY">
              {costCategories.map((category) => (
                <option key={category} value={category}>
                  {copy.categories[category]}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            {copy.label}
            <input name="label" required maxLength={160} className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.amount}
            <input name="amount" required inputMode="decimal" placeholder="0.00" className={fieldClass} />
          </label>
          <label className={`${labelClass} flex items-center gap-2 pb-2`}>
            <input name="direct" type="checkbox" defaultChecked />
            {copy.direct}
          </label>
          <button type="submit" className={buttonClass}>
            {copy.addCost}
          </button>
        </form>
      </Panel>

      <Panel title={copy.output}>
        <form action={saveBatchOutput} className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:items-end">
          {hidden}
          <label className={labelClass}>
            {copy.rawMeat}
            <input name="rawMeatWeightG" required inputMode="numeric" defaultValue={output?.rawMeatWeightG ?? batch.rawMeatWeightG ?? ""} className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.finished}
            <input name="finishedWeightG" required inputMode="numeric" defaultValue={output?.finishedWeightG ?? ""} className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.saleable}
            <input name="saleableWeightG" required inputMode="numeric" defaultValue={output?.saleableWeightG ?? ""} className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.sample}
            <input name="sampleWeightG" inputMode="numeric" defaultValue={output?.sampleWeightG ?? ""} className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.waste}
            <input name="wasteWeightG" inputMode="numeric" defaultValue={output?.wasteWeightG ?? ""} className={fieldClass} />
          </label>
          <button type="submit" className={buttonClass}>
            {copy.save}
          </button>
        </form>
      </Panel>

      <Panel title={copy.evaluation} hint={copy.evaluationHint}>
        <form action={saveBatchEvaluation} className="grid gap-4">
          {hidden}
          <div className="grid gap-4 sm:grid-cols-4">
            {scoreFields.map((field) => (
              <label key={field} className={labelClass}>
                {copy.scores[field]}
                {field === "heatBalance" ? <span className="ml-1 normal-case tracking-normal">({copy.optional})</span> : null}
                <input
                  name={field}
                  type="number"
                  min={1}
                  max={10}
                  step={1}
                  required={field !== "heatBalance"}
                  defaultValue={evaluation?.[field] ?? ""}
                  className={fieldClass}
                />
              </label>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["wentWell", "wentPoorly", "nextChange", "ownerNote"] as const).map((field) => (
              <label key={field} className={labelClass}>
                {copy[field]}
                <textarea name={field} rows={3} maxLength={5000} defaultValue={evaluation?.[field] ?? ""} className={fieldClass} />
              </label>
            ))}
          </div>
          <label className={`${labelClass} max-w-xs`}>
            {copy.decision}
            <select name="decision" required className={fieldClass} defaultValue={evaluation?.decision ?? ""}>
              <option value="" disabled>
                —
              </option>
              {(["PASS", "REPEAT", "FAIL"] as const).map((decision) => (
                <option key={decision} value={decision}>
                  {copy.decisions[decision]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={buttonClass}>
            {copy.save}
          </button>
        </form>
      </Panel>

      <Panel title={copy.photos}>
        {batch.assets.length === 0 ? <p className="text-sm text-[#b7aa9d]">{copy.noPhotos}</p> : null}
        {batch.assets.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {batch.assets.map((asset) => (
              <li key={asset.id} className="grid gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/private-media/${asset.id}`} alt={asset.caption ?? batch.code} className="aspect-square w-full rounded-lg object-cover" />
                <div className="flex items-start justify-between gap-2 text-xs text-[#b7aa9d]">
                  <span>{asset.caption}</span>
                  <form action={removeBatchPhoto}>
                    {hidden}
                    <input type="hidden" name="assetId" value={asset.id} />
                    <button type="submit" className={quietButtonClass}>
                      {copy.remove}
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        <form action={addBatchPhoto} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          {hidden}
          <label className={labelClass}>
            {copy.addPhoto}
            <input name="photo" type="file" required accept="image/jpeg,image/png,image/webp" className={fieldClass} />
          </label>
          <label className={labelClass}>
            {copy.photoCaption}
            <input name="caption" maxLength={255} className={fieldClass} />
          </label>
          <button type="submit" className={buttonClass}>
            {copy.addPhoto}
          </button>
        </form>
      </Panel>
    </AdminPage>
  );
}
