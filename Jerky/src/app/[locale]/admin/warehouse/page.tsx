import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/AdminPage";
import { Notice, fieldClass, quietButtonClass, tableHeadClass } from "@/components/admin/ui";
import { setMinimumStock } from "@/features/admin/stock-actions";
import { listStock } from "@/features/batches/stock-queries";
import type { StockLevel } from "@/features/costing/stock";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.admin.terminal.warehouse };
}

export default async function AdminWarehousePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  const rows = await listStock();
  const copy = dict.stock;
  const units = dict.admin.terminal.recipe.units;
  const show = (level: StockLevel, key: "bought" | "used" | "left") => amount(level[key], level.unit, units, locale);

  return (
    <AdminPage title={dict.admin.terminal.warehouse} lede={copy.lede}>
      {query.saved ? <Notice tone="ok">{dict.admin.saved}</Notice> : null}
      {query.error ? <Notice tone="error">{copy.error}</Notice> : null}
      {rows.length === 0 ? <p className="text-sm text-[#b7aa9d]">{copy.empty}</p> : null}
      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="py-2 pr-4 font-medium">{copy.ingredient}</th>
                <th className="py-2 pr-4 font-medium">{copy.bought}</th>
                <th className="py-2 pr-4 font-medium">{copy.used}</th>
                <th className="py-2 pr-4 font-medium">{copy.left}</th>
                <th className="py-2 font-medium" title={copy.minimumHint}>
                  {copy.minimum}
                </th>
              </tr>
            </thead>
            <tbody className="rise-rows">
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-white/10 align-top">
                  <td className="py-3 pr-4">
                    {row.name}
                    {row.low ? <span className="ml-2 rounded bg-chili/20 px-1.5 py-0.5 text-xs text-chili">{copy.low}</span> : null}
                  </td>
                  {row.levels.length === 0 ? (
                    <td colSpan={3} className="py-3 pr-4 text-[#9c9186]">
                      {copy.none}
                    </td>
                  ) : (
                    (["bought", "used", "left"] as const).map((key) => (
                      <td key={key} className={`py-3 pr-4 tabular-nums ${key === "left" && row.low ? "text-chili" : ""}`}>
                        {row.levels.map((level) => (
                          <div key={level.family}>{show(level, key)}</div>
                        ))}
                      </td>
                    ))
                  )}
                  <td className="py-3">
                    <form action={setMinimumStock} className="flex items-center gap-2">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={row.id} />
                      <input
                        name="minimum"
                        inputMode="decimal"
                        defaultValue={row.minimum ?? ""}
                        placeholder={row.levels[0] ? units[row.levels[0].unit] : units.G}
                        aria-label={`${row.name}: ${copy.minimum}`}
                        className={`${fieldClass} mt-0 w-28`}
                      />
                      <button type="submit" className={quietButtonClass}>
                        {copy.save}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-[#9c9186]">{copy.minimumHint}</p>
        </div>
      ) : null}
    </AdminPage>
  );
}

/** 1500 g reads better as 1.5 kg; base units stay for small amounts. */
function amount(value: number, unit: StockLevel["unit"], units: Record<string, string>, locale: Locale) {
  if ((unit === "G" || unit === "ML") && Math.abs(value) >= 1000) {
    return `${formatNumber(value / 1000, locale)} ${units[unit === "G" ? "KG" : "L"]}`;
  }
  return `${formatNumber(value, locale)} ${units[unit]}`;
}
