import type { Metadata } from "next";
import Link from "next/link";
import { Desk } from "@/components/admin/Desk";
import { RangeSelect } from "@/components/admin/RangeSelect";
import { adminPulse } from "@/features/admin/queries";
import { listLowStock } from "@/features/batches/stock-queries";
import { readLocale } from "@/lib/i18n/request";

const ranges = [7, 30, 90] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.admin.overviewTitle };
}

export default async function AdminHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  const days = ranges.find((item) => String(item) === query.range) ?? 30;
  const [pulse, lowStock] = await Promise.all([adminPulse(days), listLowStock()]);
  const copy = dict.admin.terminal;

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl leading-none font-medium">{dict.admin.overviewTitle}</h1>
          <p className="mt-2 text-sm text-[#b7aa9d]">{dict.admin.overviewLede}</p>
        </div>
        <RangeSelect
          value={String(days)}
          label={copy.ranges["30"]}
          options={ranges.map((item) => ({ value: String(item), label: copy.ranges[String(item) as "7" | "30" | "90"] }))}
        />
      </div>
      {lowStock.length > 0 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-chili/40 bg-chili/10 px-4 py-3 text-sm">
          <span>
            <strong className="font-semibold">{dict.stock.lowTitle}.</strong> {dict.stock.lowBody}{" "}
            {lowStock.map((row) => row.name).join(", ")}
          </span>
          <Link href={`/${locale}/admin/warehouse`} className="text-[#e7d3bc] underline-offset-4 hover:underline">
            {dict.stock.open} →
          </Link>
        </div>
      ) : null}
      <div className="mt-6">
        <Desk locale={locale} dict={dict} pulse={pulse} />
      </div>
    </div>
  );
}
