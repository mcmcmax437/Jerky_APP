import Link from "next/link";
import { LanguageSwitcher } from "@/components/brand/LanguageSwitcher";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

export function ClosedSite({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <main id="content" className="grid min-h-screen place-items-center bg-coal px-6 text-bone">
      <div className="w-full max-w-lg">
        <LanguageSwitcher locale={locale} label={dict.nav.language} />
        <h1 className="mt-8 pack-type font-display text-[32px] leading-[1.1] font-normal md:text-[44px]">{dict.closed.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-ash">{dict.closed.body}</p>
        <Link href={`/${locale}/login`} className="mt-8 inline-block text-sm font-medium text-copper">
          {dict.closed.login}
        </Link>
      </div>
    </main>
  );
}
