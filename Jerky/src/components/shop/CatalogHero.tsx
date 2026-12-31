import { Button } from "@/components/ui/Button";

/** The pack is the hero: it stands in the middle, with the first word of the title on its left and the rest on its right. */
export function CatalogHero({
  title,
  lede,
  action,
}: {
  title: string;
  lede: string;
  action: { href: string; label: string };
}) {
  const [first, ...rest] = title.split(" ");
  return (
    <section className="studio-light [--pack:clamp(28rem,min(100svh-9.5rem,46vw),49.5rem)] relative isolate flex h-[calc(100svh-4rem)] max-h-[54rem] min-h-[34rem] flex-col items-center px-5 pt-6 pb-6 text-bone lg:h-[calc(100svh-4.75rem)] lg:min-h-[36rem] lg:px-16 lg:pt-2 lg:pb-6">
      <h1 className="pack-type z-10 text-center font-display text-[clamp(2rem,10.4vw,3.5rem)] leading-[1.05] font-normal lg:pointer-events-none lg:absolute lg:inset-x-16 lg:top-[42%] lg:flex lg:justify-between lg:text-[min(3.7vw,4rem)] lg:whitespace-nowrap">
        <span className="block lg:w-1/2 lg:pr-[calc(var(--pack)*0.33+1.5rem)] lg:text-right">{first} </span>
        <span className="block lg:w-1/2 lg:pl-[calc(var(--pack)*0.33+1.5rem)] lg:text-left">{rest.join(" ")}</span>
      </h1>
      <div className="relative mt-5 min-h-0 w-full flex-1 lg:my-auto lg:h-[var(--pack)] lg:flex-none">
        <span aria-hidden="true" className="absolute inset-x-0 -bottom-4 mx-auto h-9 w-[min(80%,34rem)] bg-[radial-gradient(closest-side,rgba(0,0,0,0.8),transparent)]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/catalog/cutout/original.webp"
          alt=""
          width={540}
          height={780}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-contain object-bottom"
        />
      </div>
      <p className="mt-6 hidden max-w-60 text-lg leading-relaxed lg:absolute lg:bottom-16 lg:left-[max(4rem,50vw-41rem)] lg:block">{lede}</p>
      <Button href={action.href} className="mt-9 w-full sm:w-auto sm:min-w-64 lg:absolute lg:right-[max(4rem,50vw-41rem)] lg:bottom-16 lg:min-w-0 lg:px-9">
        {action.label}
      </Button>
    </section>
  );
}
