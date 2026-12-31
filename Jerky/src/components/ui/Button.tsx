import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "solid" | "outline";

const styles: Record<Variant, string> = {
  solid: "bg-bone text-coal hover:bg-white",
  outline: "border border-bone/25 text-bone hover:border-bone/60",
};

/** One button shape for the whole shop. Also used on raw <button> elements that need their own markup. */
export function buttonClass(variant: Variant = "solid", className = "") {
  return `press inline-flex min-h-12 items-center justify-center gap-2 rounded-xs px-6 text-[15px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant]} ${className}`;
}

type Shared = {
  variant?: Variant;
  className?: string;
  children: ReactNode;
};

export function Button(props: Shared & ({ href: string } | { href?: undefined; type?: "button" | "submit"; disabled?: boolean })) {
  const className = buttonClass(props.variant, props.className);

  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={className}>
        {props.children}
      </Link>
    );
  }

  return (
    <button type={props.type ?? "button"} className={className} disabled={props.disabled}>
      {props.children}
    </button>
  );
}
