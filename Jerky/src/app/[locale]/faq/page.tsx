import type { Metadata } from "next";
import { PageBody, PageIntro } from "@/components/layout/PageIntro";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.faq.title, description: dict.faq.lede };
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { dict } = await readLocale(params);

  return (
    <>
      <PageIntro title={dict.faq.title} lede={dict.faq.lede} />
      <PageBody>
        <div className="max-w-3xl divide-y divide-bone/12 border-y border-bone/12">
          {dict.faq.items.map((item) => (
            <details key={item.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper md:text-xl">
                {item.q}
                <span aria-hidden="true" className="relative h-4 w-4 shrink-0 text-copper before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-current group-open:after:hidden" />
              </summary>
              <p className="max-w-2xl pb-6 text-base leading-relaxed text-ash">{item.a}</p>
            </details>
          ))}
        </div>
      </PageBody>
    </>
  );
}
