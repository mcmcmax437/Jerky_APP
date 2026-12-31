import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { CatalogHero } from "@/components/shop/CatalogHero";
import { ShopCatalog } from "@/components/shop/ShopCatalog";
import { Button } from "@/components/ui/Button";
import { ownPackshot, packCutout } from "@/features/catalog/packshots";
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

  const packs = products.flatMap(({ slug, name, accent }) => {
    const src = packCutout(ownPackshot(slug) ?? "");
    return src ? [{ slug, name, accent, src }] : [];
  });

  return (
    <>
      <CatalogHero
        title={dict.home.title}
        lede={dict.home.lede}
        action={{ href: "#flavors", label: dict.home.action }}
        packs={packs}
        packsLabel={dict.home.flavorsTitle}
        productBase={`/${locale}/product`}
      />
      <ShopCatalog locale={locale} dict={dict} products={products} title={dict.home.flavorsTitle} />
      <section className="relative isolate flex min-h-[38rem] overflow-hidden bg-coal text-bone md:min-h-[40rem] md:items-center">
        <picture>
          <source media="(min-width: 768px)" srcSet="/home/hero-jerky-16x9.jpg" width={2560} height={1440} />
          <img
            src="/home/hero-jerky-phone.jpg"
            alt=""
            width={1100}
            height={1280}
            loading="lazy"
            className="absolute inset-0 -z-10 h-full w-full object-cover object-bottom md:object-[60%_70%]"
          />
        </picture>
        <div className="meat-shade absolute inset-0 -z-10" />
        <Container className="pt-14 md:py-28">
          <h2 className="pack-type max-w-xl font-display text-[30px] leading-[1.1] font-normal text-balance md:text-[48px]">{dict.story.title}</h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed">{dict.story.paragraphs[0]}</p>
          <Button href={`/${locale}/our-story`} variant="outline" className="mt-7">
            {dict.nav.story}
          </Button>
        </Container>
      </section>
    </>
  );
}
