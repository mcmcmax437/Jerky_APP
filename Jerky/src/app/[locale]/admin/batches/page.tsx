import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage } from "@/components/admin/AdminPage";
import { Notice, Panel, buttonClass, fieldClass, labelClass, tableHeadClass } from "@/components/admin/ui";
import { createBatch } from "@/features/admin/batch-actions";
import { listBatchVersions, listBatches } from "@/features/batches/queries";
import { formatAmount, formatDate, formatPercent } from "@/lib/format";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.admin.terminal.batches };
}

export default async function AdminBatchesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; deleted?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  const [batches, versions] = await Promise.all([listBatches(), listBatchVersions()]);
  const copy = dict.batch;
  const today = new Date().toISOString().slice(0, 10);
  const error = query.error === "code" ? copy.errors.code : query.error ? copy.errors.fields : null;

  return (
    <AdminPage title={dict.admin.terminal.batches} lede={copy.lede}>
      {query.deleted ? <Notice tone="ok">{copy.deleted}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <Panel title={copy.newTitle} hint={versions.length === 0 ? copy.noVersions : copy.newHint}>
        {versions.length > 0 ? (
          <form action={createBatch} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input type="hidden" name="locale" value={locale} />
            <label className={`${labelClass} sm:col-span-2`}>
              {copy.version}
              <select name="versionId" required className={fieldClass} defaultValue="">
                <option value="" disabled>
                  —
                </option>
                {versions.map((version) => (
                  <option key={version.id} value={version.id}>
                    {version.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              {copy.madeOn}
              <input name="madeOn" type="date" required defaultValue={today} className={fieldClass} />
            </label>
            <label className={labelClass}>
              {copy.rawMeat}
              <input name="rawMeatWeightG" inputMode="numeric" placeholder="1000" className={fieldClass} />
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              {copy.code}
              <input name="code" maxLength={40} placeholder={copy.codeHint} className={fieldClass} />
            </label>
            <div className="flex items-end sm:col-span-2">
              <button type="submit" className={buttonClass}>
                {copy.create}
              </button>
            </div>
          </form>
        ) : null}
      </Panel>

      {batches.length === 0 ? <p className="text-sm text-[#b7aa9d]">{copy.empty}</p> : null}
      {batches.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className="py-2 pr-4 font-medium">{copy.code}</th>
                <th className="py-2 pr-4 font-medium">{copy.version}</th>
                <th className="py-2 pr-4 font-medium">{copy.madeOn}</th>
                <th className="py-2 pr-4 font-medium">{copy.yield}</th>
                <th className="py-2 pr-4 font-medium">{copy.packs}</th>
                <th className="py-2 pr-4 font-medium">{copy.perPackDirect}</th>
                <th className="py-2 pr-4 font-medium">{copy.score}</th>
                <th className="py-2 font-medium">{copy.decision}</th>
              </tr>
            </thead>
            <tbody className="rise-rows">
              {batches.map((batch) => (
                <tr key={batch.id} className="border-t border-white/10">
                  <td className="py-3 pr-4">
                    <Link href={`/${locale}/admin/batches/${batch.id}`} className="text-[#e7d3bc] underline-offset-4 hover:underline">
                      {batch.code}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">
                    {batch.recipeVersion.recipe.title} · v{batch.recipeVersion.versionNumber}
                  </td>
                  <td className="py-3 pr-4">{formatDate(batch.madeOn, locale)}</td>
                  <td className="py-3 pr-4 tabular-nums">
                    {batch.summary.yieldPercent == null ? "—" : formatPercent(batch.summary.yieldPercent, locale)}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{batch.output ? batch.summary.packs : "—"}</td>
                  <td className="py-3 pr-4 tabular-nums">
                    {batch.summary.directPerPack == null ? "—" : formatAmount(batch.summary.directPerPack, locale)}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{batch.evaluation ? `${batch.evaluation.overall} / 10` : "—"}</td>
                  <td className="py-3">{batch.decision ? copy.decisions[batch.decision] : copy.noDecision}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </AdminPage>
  );
}
