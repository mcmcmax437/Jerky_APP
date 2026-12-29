import type { Metadata } from "next";
import { PageBody, PageIntro } from "@/components/layout/PageIntro";
import { Button } from "@/components/ui/Button";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.nav.contact, description: dict.contact.lede };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale, dict } = await readLocale(params);

  return (
    <>
      <PageIntro title={dict.contact.title} lede={dict.contact.lede} />
      <PageBody>
        <div>
          <Button href={`/${locale}/chat`}>{dict.contact.action}</Button>
        </div>
      </PageBody>
    </>
  );
}
