import Link from "next/link";
import { Notice, Panel, Stat, fieldClass, labelClass, quietButtonClass } from "@/components/admin/ui";
import { saveTargetMargin } from "@/features/admin/margin-actions";
import { marginPercent, priceForMargin, type BatchSummary } from "@/features/costing/batch";
import { formatAmount, formatDate, formatPercent } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

/** Cost of one pack from the newest passed batch against the shop price. */
export function MarginPanel({
  locale,
  dict,
  productId,
  priceMinor,
  target,
  batch,
  error,
}: {
  locale: Locale;
  dict: Dictionary;
  productId: string;
  priceMinor: number | null;
  target: number;
  batch: { id: string; code: string; madeOn: Date; summary: BatchSummary } | null;
  error: boolean;
}) {
  const copy = dict.margin;
  const price = priceMinor == null ? null : priceMinor / 100;
  const money = (value: number | null) => (value == null ? "—" : formatAmount(value, locale));
  const percent = (value: number | null) => (value == null ? "—" : formatPercent(value, locale));
  const direct = batch?.summary.directPerPack ?? null;
  const full = batch?.summary.extendedPerPack ?? null;
  const basis = full ?? direct;

  return (
    <Panel title={copy.title} hint={batch ? copy.hint : copy.noBatch}>
      {error ? <Notice tone="error">{copy.error}</Notice> : null}
      {batch ? (
        <>
          <p className="text-sm text-[#b7aa9d]">
            {copy.batch}:{" "}
            <Link href={`/${locale}/admin/batches/${batch.id}`} className="text-[#e7d3bc] underline-offset-4 hover:underline">
              {batch.code}
            </Link>{" "}
            · {formatDate(batch.madeOn, locale)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Stat label={copy.directCost} value={money(direct)} />
            <Stat label={copy.fullCost} value={money(full)} />
            <Stat label={copy.price} value={price == null ? copy.noPrice : money(price)} />
            <Stat label={copy.marginDirect} value={percent(direct == null || price == null ? null : marginPercent(direct, price))} />
            <Stat label={copy.marginFull} value={percent(full == null || price == null ? null : marginPercent(full, price))} />
            <Stat label={copy.suggested} value={money(basis == null ? null : priceForMargin(basis, target))} />
          </div>
        </>
      ) : null}
      <form action={saveTargetMargin} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="productId" value={productId} />
        <label className={labelClass}>
          {copy.target}
          <input name="target" inputMode="decimal" defaultValue={target} className={`${fieldClass} w-28`} />
        </label>
        <button type="submit" className={`${quietButtonClass} pb-2`}>
          {copy.save}
        </button>
      </form>
    </Panel>
  );
}
