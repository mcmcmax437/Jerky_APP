import { packSizes, type PackSize } from "@/features/cart/quote";
import { formatWeight } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";

export function PackSizePicker({
  value,
  onChange,
  label,
  locale,
}: {
  value: PackSize;
  onChange: (size: PackSize) => void;
  label: string;
  locale: Locale;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-4 gap-2">
      {packSizes.map((size) => {
        const pressed = value === size;
        return (
          <button
            key={size}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(size)}
            className={`press h-12 rounded-md border text-[15px] tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper ${
              pressed ? "border-bone text-bone" : "border-bone/12 text-ash hover:border-bone/40"
            }`}
          >
            {formatWeight(Number(size), locale)}
          </button>
        );
      })}
    </div>
  );
}
