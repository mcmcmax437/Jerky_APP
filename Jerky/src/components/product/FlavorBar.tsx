import type { CatalogProduct } from "@/features/catalog/types";

const tones: Record<CatalogProduct["accent"], string> = {
  bone: "bg-bone",
  teriyaki: "bg-copper",
  chili: "bg-chili-bar",
};

/** The short bar printed on every pack under the flavor name. Its color is the flavor group. */
export function FlavorBar({ accent, className = "" }: { accent: CatalogProduct["accent"]; className?: string }) {
  return <span aria-hidden="true" className={`block h-[3px] w-7 ${tones[accent]} ${className}`} />;
}
