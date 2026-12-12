import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/AdminPage";
import { Notice, Panel, buttonClass, fieldClass, labelClass, quietButtonClass, tableHeadClass } from "@/components/admin/ui";
import { createPromoCode, deletePromoCode, togglePromoCode } from "@/features/admin/promo-actions";
import { prisma } from "@/lib/db/prisma";
import { formatAmount, formatDate } from "@/lib/format";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.promo.admin.title };
}

export default async function AdminPromoPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  const copy = dict.promo.admin;
  const codes = await prisma.promoCode.findMany({ orderBy: [{ active: "desc" }, { createdAt: "desc" }] });
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={`${labelClass} grid gap-2`}>
      {label}
      <input name={name} className={fieldClass} {...props} />
    </label>
  );

  return (
    <AdminPage title={copy.title} lede={copy.lede}>
      {query.saved ? <Notice tone="ok">{copy.saved}</Notice> : null}
      {query.error ? <Notice tone="error">{query.error === "exists" ? copy.exists : copy.error}</Notice> : null}

      <Panel title={copy.create}>
        <form action={createPromoCode} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <input type="hidden" name="locale" value={locale} />
          {field("code", copy.code, { required: true, maxLength: 40, autoCapitalize: "characters", placeholder: "JERKY10" })}
          {field("percentOff", copy.percentOff, { inputMode: "numeric", placeholder: "10" })}
          {field("amountOff", copy.amountOff, { inputMode: "decimal" })}
          {field("minSubtotal", copy.minSubtotal, { inputMode: "decimal" })}
          {field("startsAt", copy.startsAt, { type: "date" })}
          {field("endsAt", copy.endsAt, { type: "date" })}
          {field("maxUses", copy.maxUses, { inputMode: "numeric" })}
          {field("note", copy.note, { maxLength: 255 })}
          <div className="sm:col-span-2 lg:col-span-4">
            <button type="submit" className={buttonClass}>
              {copy.add}
            </button>
          </div>
        </form>
      </Panel>

      {codes.length === 0 ? <p className="text-sm text-[#b7aa9d]">{copy.empty}</p> : null}
      {codes.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="py-2 pr-4 font-medium">{copy.code}</th>
                <th className="py-2 pr-4 font-medium">{dict.promo.discount}</th>
                <th className="py-2 pr-4 font-medium">{copy.minSubtotal}</th>
                <th className="py-2 pr-4 font-medium">{copy.startsAt} – {copy.endsAt}</th>
                <th className="py-2 pr-4 font-medium">{copy.uses}</th>
                <th className="py-2 pr-4 font-medium">{copy.status}</th>
                <th className="py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {codes.map((promo) => (
                <tr key={promo.id} className="border-t border-white/10 align-top">
                  <td className="py-3 pr-4">
                    <span className="font-semibold tracking-wide text-[#f0d3b8]">{promo.code}</span>
                    {promo.note ? <span className="mt-1 block text-xs text-[#9c9186]">{promo.note}</span> : null}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">
                    {promo.percentOff != null ? `${promo.percentOff}%` : formatAmount((promo.amountOffMinor ?? 0) / 100, locale)}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">
                    {promo.minSubtotalMinor == null ? "—" : formatAmount(promo.minSubtotalMinor / 100, locale)}
                  </td>
                  <td className="py-3 pr-4">
                    {promo.startsAt ? formatDate(promo.startsAt, locale) : "…"} – {promo.endsAt ? formatDate(promo.endsAt, locale) : "…"}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">
                    {promo.uses}
                    {promo.maxUses != null ? ` / ${promo.maxUses}` : ""}
                  </td>
                  <td className="py-3 pr-4">{promo.active ? copy.active : copy.inactive}</td>
                  <td className="py-3">
                    <div className="flex gap-4">
                      <form action={togglePromoCode}>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="id" value={promo.id} />
                        <button type="submit" className={quietButtonClass}>
                          {promo.active ? copy.turnOff : copy.turnOn}
                        </button>
                      </form>
                      <form action={deletePromoCode}>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="id" value={promo.id} />
                        <button type="submit" className={quietButtonClass}>
                          {copy.delete}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </AdminPage>
  );
}
