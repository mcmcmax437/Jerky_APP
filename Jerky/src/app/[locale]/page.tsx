import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { CatalogHero } from "@/components/shop/CatalogHero";
import { ShopCatalog } from "@/components/shop/ShopCatalog";
import { Button } from "@/components/ui/Button";
import { listProducts } from "@/features/catalog/queries";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return {
    title: { absolute: dict.meta.siteName },
    description: dict.home.lede,
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const products = await listProducts(locale);

  return (
    <>
      <CatalogHero title={dict.home.title} lede={dict.home.lede} action={{ href: "#flavors", label: dict.home.action }} />
      <ShopCatalog locale={locale} dict={dict} products={products} title={dict.home.flavorsTitle} />
      <section className="border-t border-bone/12 bg-coal text-bone">
        <Container className="grid gap-6 py-16 md:grid-cols-2 md:gap-16 md:py-28">
          <h2 className="font-display text-[36px] leading-[1.05] font-normal text-balance md:text-[52px]">{dict.story.title}</h2>
          <div>
            <p className="max-w-xl text-lg leading-relaxed text-ash">{dict.story.paragraphs[0]}</p>
            <Button href={`/${locale}/our-story`} variant="outline" className="mt-7">
              {dict.nav.story}
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
