import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/AdminPage";
import { setPanelLocale, setSiteClosed } from "@/features/admin/settings-actions";
import { getPanelLocale, isSiteClosed } from "@/features/admin/queries";
import { readLocale } from "@/lib/i18n/request";
import { locales } from "@/lib/i18n/locales";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.admin.terminal.settings };
}

export default async function AdminSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  const [saved, closed] = await Promise.all([getPanelLocale(), isSiteClosed()]);
  const copy = dict.admin.terminal;

  return (
    <AdminPage title={copy.settings} lede={copy.settingsLede}>
      {query.saved ? <p className="text-sm text-linen">{dict.admin.saved}</p> : null}
      <p className="mt-4 text-sm text-linen/70">
        {copy.language}: {saved ?? locale}
      </p>
      <div className="mt-6 flex flex-wrap gap-x-3 gap-y-3">
        {locales.map((item) => (
          <form key={item} action={setPanelLocale} className="flex items-center gap-2">
            <input type="hidden" name="locale" value={item} />
            <button
              type="submit"
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                item === locale ? "bg-linen text-graphite" : "border border-linen/15 text-linen/70"
              }`}
            >
              {item.toUpperCase()}
            </button>
          </form>
        ))}
      </div>
      <section className="mt-10 max-w-xl border-t border-linen/10 pt-8">
        <h2 className="text-lg">{closed ? copy.siteClosed : copy.siteOpen}</h2>
        <p className="mt-2 text-sm text-linen/70">{copy.siteClosedBody}</p>
        <form action={setSiteClosed} className="mt-5">
          <input type="hidden" name="current" value={locale} />
          <input type="hidden" name="closed" value={closed ? "0" : "1"} />
          <button type="submit" className="rounded-lg bg-linen px-4 py-2 text-sm font-medium text-graphite">
            {closed ? copy.openSite : copy.closeSite}
          </button>
        </form>
      </section>
    </AdminPage>
  );
}
