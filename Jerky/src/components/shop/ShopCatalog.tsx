"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ShopCard } from "@/components/shop/ShopCard";
import { meatTypes, type MeatTypeName } from "@/features/admin/recipe";
import type { CatalogProduct } from "@/features/catalog/types";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

type FlavorName = "classic" | "sweet" | "hot";
type Flavor = "all" | FlavorName;
type PriceFilter = "any" | "set" | "pending";
type Sort = "recommended" | "name";
type View = "grid" | "list";

const flavorOf: Record<CatalogProduct["accent"], Exclude<Flavor, "all">> = {
  bone: "classic",
  teriyaki: "sweet",
  chili: "hot",
};

export function ShopCatalog({
  locale,
  dict,
  products,
  title,
  criteria = false,
}: {
  locale: Locale;
  dict: Dictionary;
  products: CatalogProduct[];
  /** Section heading. Left out where the page already has a title. */
  title?: string;
  /** Search, filters, sorting and view, on the full shop page. */
  criteria?: boolean;
}) {
  const [flavors, setFlavors] = useState<FlavorName[]>([]);
  const [meats, setMeats] = useState<MeatTypeName[]>([]);
  const [priced, setPriced] = useState<PriceFilter>("any");
  const [query, setQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sort, setSort] = useState<Sort>("recommended");
  const [view, setView] = useState<View>("grid");
  const filterRef = useRef<HTMLDivElement>(null);
  const filters: { id: Flavor; label: string }[] = [
    { id: "all", label: dict.home.all },
    { id: "classic", label: dict.home.classic },
    { id: "sweet", label: dict.home.sweet },
    { id: "hot", label: dict.home.hot },
  ];
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    const filtered = products.filter((product) => {
      const flavorOk = flavors.length === 0 || flavors.includes(flavorOf[product.accent]);
      const meatOk = meats.length === 0 || (product.meat != null && meats.includes(product.meat));
      const nameOk = needle.length === 0 || product.name.toLocaleLowerCase(locale).includes(needle);
      const priceOk = priced === "any" || (priced === "set" ? product.priceMinor != null : product.priceMinor == null);
      return flavorOk && meatOk && nameOk && priceOk;
    });
    if (sort === "name") return [...filtered].sort((a, b) => a.name.localeCompare(b.name, locale));
    return filtered;
  }, [flavors, locale, meats, priced, products, query, sort]);
  const filtersActive = (query.trim() ? 1 : 0) + (flavors.length > 0 ? 1 : 0) + (meats.length > 0 ? 1 : 0) + (priced !== "any" ? 1 : 0);

  useEffect(() => {
    if (!filterOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!filterRef.current?.contains(event.target as Node)) setFilterOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFilterOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [filterOpen]);

  return (
    <section id="flavors" className="isolate scroll-mt-20 overflow-x-clip bg-coal text-bone">
      <div className={`mx-auto max-w-[90rem] px-5 pb-12 md:px-8 lg:px-16 md:pb-16 ${title ? "pt-16 md:pt-24" : ""}`}>
        {title ? <h2 className="mb-5 pack-type font-display text-center text-[32px] leading-tight font-normal md:text-[48px]">{title}</h2> : null}
        <div className={`flex flex-col gap-4 lg:flex-row lg:items-center ${criteria ? "relative z-10 lg:justify-between" : "items-center justify-center"}`}>
          <div role="group" aria-label={dict.home.filtersLabel} className={`-mx-3 flex flex-wrap ${criteria ? "" : "justify-center"}`}>
            {filters.map((item) => {
              const active = item.id === "all" ? flavors.length === 0 : flavors.length === 1 && flavors[0] === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (item.id === "all") {
                      setFlavors([]);
                      return;
                    }
                    const next = item.id;
                    setFlavors((current) => (current.length === 1 && current[0] === next ? [] : [next]));
                  }}
                  className={`press relative inline-flex h-11 items-center px-3 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper ${
                    active ? "text-bone after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:bg-copper" : "text-ash hover:text-bone"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          {criteria ? (
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
              <div ref={filterRef} className="relative">
                <button
                  type="button"
                  aria-expanded={filterOpen}
                  aria-controls="shop-filter"
                  onClick={() => setFilterOpen((current) => !current)}
                  className={`press inline-flex h-11 items-center gap-2 rounded-xs px-4 text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper ${
                    filtersActive > 0 || filterOpen ? "bg-bone/10 text-bone" : "border border-bone/12 text-bone hover:border-bone/30"
                  }`}
                >
                  {dict.shop.filter}
                  {filtersActive > 0 ? <span className="text-sm tabular-nums text-copper">{filtersActive}</span> : null}
                </button>
                {filterOpen ? (
                  <div id="shop-filter" className="absolute left-0 z-30 mt-2 max-h-[min(32rem,calc(100vh-8rem))] w-[min(20rem,calc(100vw-2.5rem))] overflow-y-auto rounded-xs border border-bone/12 bg-soot p-4 text-bone shadow-2xl shadow-black/60 lg:left-auto lg:right-0">
                    <label className="block text-sm font-medium">
                      {dict.shop.search}
                      <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={dict.shop.searchPlaceholder}
                        className="mt-2 w-full rounded-xs border border-bone/12 bg-coal px-3 py-2 text-base font-normal outline-none focus-visible:border-bone/60"
                      />
                    </label>
                    <fieldset className="mt-4">
                      <legend className="text-sm font-medium">{dict.shop.flavor}</legend>
                      <div className="mt-2 grid gap-2">
                        {filters.filter((item) => item.id !== "all").map((item) => (
                          <label key={item.id} className="flex items-center gap-2 text-base font-normal">
                            <input
                              type="checkbox"
                              checked={flavors.includes(item.id as FlavorName)}
                              onChange={() =>
                                setFlavors((current) =>
                                  current.includes(item.id as FlavorName)
                                    ? current.filter((flavor) => flavor !== item.id)
                                    : [...current, item.id as FlavorName],
                                )
                              }
                              className="h-4 w-4 accent-copper"
                            />
                            {item.label}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset className="mt-4">
                      <legend className="text-sm font-medium">{dict.shop.meat}</legend>
                      <div className="mt-2 grid gap-2">
                        {meatTypes.map((meat) => (
                          <label key={meat} className="flex items-center gap-2 text-base font-normal">
                            <input
                              type="checkbox"
                              checked={meats.includes(meat)}
                              onChange={() =>
                                setMeats((current) => (current.includes(meat) ? current.filter((item) => item !== meat) : [...current, meat]))
                              }
                              className="h-4 w-4 accent-copper"
                            />
                            {dict.admin.terminal.recipe.meats[meat]}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset className="mt-4">
                      <legend className="text-sm font-medium">{dict.shop.price}</legend>
                      <div className="mt-2 grid gap-2">
                        {(
                          [
                            ["any", dict.shop.priceAny],
                            ["set", dict.shop.priceSet],
                            ["pending", dict.shop.pricePending],
                          ] as const
                        ).map(([id, label]) => (
                          <label key={id} className="flex items-center gap-2 text-base font-normal">
                            <input
                              type="radio"
                              name="shop-price"
                              checked={priced === id}
                              onChange={() => setPriced(id)}
                              className="h-4 w-4 accent-copper"
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setFlavors([]);
                        setMeats([]);
                        setPriced("any");
                      }}
                      className="mt-2 min-h-11 text-sm font-medium text-ash hover:text-bone"
                    >
                      {dict.shop.reset}
                    </button>
                  </div>
                ) : null}
              </div>
            <label className="inline-flex min-w-0 max-w-full items-center gap-2 h-11 rounded-xs border border-bone/12 px-3 text-[15px] text-ash">
              <span className="sr-only sm:not-sr-only sm:shrink-0">{dict.home.sortLabel}:</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as Sort)}
                className="min-w-0 max-w-full bg-transparent text-[16px] text-bone outline-none md:text-[15px]"
              >
                <option className="bg-soot" value="recommended">{dict.home.sortRecommended}</option>
                <option className="bg-soot" value="name">{dict.home.sortName}</option>
              </select>
            </label>
            <div className="hidden h-11 shrink-0 overflow-hidden sm:inline-flex rounded-xs border border-bone/12">
              <button
                type="button"
                aria-label={dict.shop.viewGrid}
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
                className={`press grid h-full w-11 place-items-center ${view === "grid" ? "bg-bone/10 text-bone" : "text-ash hover:text-bone"}`}
              >
                <GridMark />
              </button>
              <button
                type="button"
                aria-label={dict.shop.viewList}
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
                className={`press grid h-full w-11 place-items-center ${view === "list" ? "bg-bone/10 text-bone" : "text-ash hover:text-bone"}`}
              >
                <ListMark />
              </button>
            </div>
            </div>
          ) : null}
        </div>
        {visible.length === 0 ? <p className="mt-8 text-base text-ash">{dict.shop.empty}</p> : null}
        <div key={`${flavors.join()}-${meats.join()}-${priced}-${sort}-${view}`} className={view === "grid" ? "rise pack-rows mt-4 grid grid-cols-2 gap-x-4 md:grid-cols-3 md:gap-x-8" : "rise mt-8 grid gap-6"}>
          {visible.map((product) => (
            <ShopCard key={product.slug} product={product} locale={locale} dict={dict} view={view} />
          ))}
        </div>
      </div>
    </section>
  );
}

function GridMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5">
      <path d="M2.5 2.5h4.2v4.2H2.5zM9.3 2.5h4.2v4.2H9.3zM2.5 9.3h4.2v4.2H2.5zM9.3 9.3h4.2v4.2H9.3z" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function ListMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5">
      <path d="M3 4h10M3 8h10M3 12h10" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
