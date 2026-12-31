import { Button } from "@/components/ui/Button";

export function CatalogHero({
  title,
  lede,
  action,
}: {
  title: string;
  lede: string;
  action: { href: string; label: string };
}) {
  return (
    <section className="relative isolate h-[calc(100svh-8rem)] max-h-[46rem] min-h-[32rem] overflow-hidden bg-coal text-bone">
      <picture>
        <source media="(min-width: 768px)" srcSet="/home/hero-jerky-16x9.jpg" width={2560} height={1440} />
        <img
          src="/home/hero-jerky-phone.jpg"
          alt=""
          width={1100}
          height={1280}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-bottom md:object-[60%_70%]"
        />
      </picture>
      <div className="hero-shade absolute inset-0" />
      <div className="relative mx-auto flex h-full w-full max-w-[80rem] items-start px-5 pt-10 md:items-center md:px-8 md:pt-0">
        <div className="max-w-xl">
          <h1 className="font-display text-[52px] leading-[0.98] font-normal text-balance md:text-[88px]">{title}</h1>
          <p className="mt-5 max-w-sm text-lg leading-relaxed text-bone/85">{lede}</p>
          <Button href={action.href} className="mt-7">
            {action.label}
          </Button>
        </div>
      </div>
    </section>
  );
}
