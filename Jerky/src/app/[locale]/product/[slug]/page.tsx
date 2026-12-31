import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { FlavorBar } from "@/components/product/FlavorBar";
import { ProductBuy } from "@/components/product/ProductBuy";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductTabs } from "@/components/product/ProductTabs";
import { ReviewSection } from "@/components/product/ReviewSection";
import { ShopCard } from "@/components/shop/ShopCard";
import { getProductBySlug, listProducts } from "@/features/catalog/queries";
import { catalogPackshot } from "@/features/catalog/packshots";
import { getSession } from "@/features/auth/session";
import { productReviews } from "@/features/reviews/queries";
import { readLocale } from "@/lib/i18n/request";
import { ogLocale, siteOrigin } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: localeParam, slug } = await params;
  const { locale, dict } = await readLocale(Promise.resolve({ locale: localeParam }));
  const product = await getProductBySlug(locale, slug);
  if (!product) return { title: dict.shop.title };
  const image = product.images.find((item) => !item.placeholder)?.src ?? product.images[0]?.src ?? catalogPackshot(product.slug);
  return {
    title: product.name,
    description: product.profile,
    openGraph: {
      type: "website",
      siteName: dict.meta.siteName,
      locale: ogLocale(locale),
      title: product.name,
      description: product.profile,
      images: [{ url: image }],
    },
  };
}

/** schema.org Product, so search results can show the price and rating. */
function productJsonLd(
  product: NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>,
  locale: string,
  image: string,
) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.profile,
    image: new URL(image, siteOrigin()).toString(),
    sku: product.slug,
    brand: { "@type": "Brand", name: "JERKY" },
    url: `${siteOrigin()}/${locale}/product/${product.slug}`,
  };
  if (product.priceMinor != null) {
    data.offers = {
      "@type": "Offer",
      price: (product.priceMinor / 100).toFixed(2),
      priceCurrency: product.currency,
      availability: "https://schema.org/InStock",
    };
  }
  if (product.approvedReviewCount > 0 && product.averageRating != null) {
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: product.averageRating.toFixed(1),
      reviewCount: product.approvedReviewCount,
    };
  }
  // "<" escaped so a product text can never close the script tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const reviewNotices = ["sent", "invalid", "limited", "denied"] as const;

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ review?: string }>;
}) {
  const { locale: localeParam, slug } = await params;
  const { locale, dict } = await readLocale(Promise.resolve({ locale: localeParam }));
  const product = await getProductBySlug(locale, slug);
  if (!product) notFound();
  const query = await searchParams;
  const notice = reviewNotices.find((item) => item === query.review);
  const session = await getSession();
  const review = await productReviews(product.slug, session?.id ?? null);

  const others = (await listProducts(locale)).filter((item) => item.slug !== product.slug);
  const photos = product.images.filter((item) => !item.placeholder);
  const gallery = photos.length > 0 ? photos : product.images;
  const image = gallery[0]?.src ?? catalogPackshot(product.slug);
  const frames = gallery.length > 0 ? gallery : [{ src: image, kind: "packshot" }];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLd(product, locale, image) }} />
      <section className="bg-coal text-bone">
        <div className="mx-auto grid max-w-[90rem] grid-cols-[minmax(0,1fr)] items-center gap-6 px-5 pt-4 pb-14 md:px-8 lg:px-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:py-16">
          <ProductGallery images={frames} name={product.name} caption={dict.product.placeholder} zoomLabel={dict.product.zoom} />
          <div>
            <h1 className="pack-type font-display text-[36px] leading-[1.05] font-normal [overflow-wrap:anywhere] md:text-[60px]">{product.name}</h1>
            <FlavorBar accent={product.accent} className="mt-5" />
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ash">{product.card || product.profile}</p>
            {product.approvedReviewCount > 0 ? (
              <p className="mt-4 text-sm tabular-nums text-ash">
                {product.averageRating?.toFixed(1)} / 5 · {product.approvedReviewCount}
              </p>
            ) : null}
            <ProductBuy
              locale={locale}
              dict={dict}
              slug={product.slug}
              name={product.name}
              image={image}
              priceMinor={product.priceMinor}
            />
          </div>
        </div>
      </section>

      <section id="reviews" className="border-t border-bone/12 bg-coal text-bone">
        <Container className="py-12 md:py-16">
          <ProductTabs
            dict={dict}
            profile={product.profile}
            name={product.name}
            reviewCount={product.approvedReviewCount}
            averageRating={product.averageRating}
            initialTab={notice ? "reviews" : undefined}
            reviews={
              <ReviewSection
                locale={locale}
                dict={dict}
                slug={product.slug}
                reviews={review.reviews}
                state={review.state}
                notice={notice ? dict.reviews[notice] : null}
                defaultName={session?.name.split(" ")[0] ?? ""}
              />
            }
          />
        </Container>
      </section>

      {others.length > 0 ? (
        <section className="isolate overflow-x-clip border-t border-bone/12 bg-coal text-bone">
          <div className="mx-auto max-w-[90rem] px-5 pt-16 pb-8 md:px-8 lg:px-16">
            <h2 className="pack-type font-display text-center text-[28px] leading-tight font-normal md:text-[44px]">{dict.product.related}</h2>
            <div className="pack-rows pack-rows-4 mt-4 grid grid-cols-2 gap-x-4 md:grid-cols-4 md:gap-x-6">
              {others.slice(0, 4).map((item) => (
                <ShopCard key={item.slug} product={item} locale={locale} dict={dict} compact />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
