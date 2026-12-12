import type { ReactNode } from "react";

/** Shared styles for the plain server-rendered admin forms. */
export const fieldClass =
  // Phones get 16px text (smaller text makes iOS zoom in on focus) and taller fields for fingers.
  "mt-2 w-full rounded-lg border border-white/10 bg-[#100e0c] px-3 py-3 text-base font-normal normal-case tracking-normal text-[#f3efe6] outline-none placeholder:text-[#8d8278] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper sm:py-2 sm:text-sm";
export const labelClass = "text-xs font-semibold uppercase tracking-[0.16em] text-[#b7aa9d]";
export const buttonClass =
  "w-fit rounded-lg bg-[#e7d3bc] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#1a1612] disabled:opacity-40";
export const quietButtonClass = "text-xs text-[#b7aa9d] hover:text-[#f3efe6]";
export const tableHeadClass = "text-xs uppercase tracking-[0.16em] text-[#9c9186]";

export function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 rounded-xl border border-white/10 p-4">
      <div>
        <h2 className="text-base text-[#f3efe6]">{title}</h2>
        {hint ? <p className="mt-1 text-sm text-[#b7aa9d]">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border border-white/10 px-3 py-2">
      <div className="text-[11px] uppercase tracking-[0.16em] text-[#9c9186]">{label}</div>
      <div className="mt-1 text-lg tabular-nums text-[#f3efe6]">{value}</div>
    </div>
  );
}

export function Notice({ tone, children }: { tone: "ok" | "error"; children: ReactNode }) {
  return <p className={`text-sm ${tone === "ok" ? "text-emerald-300" : "text-chili"}`}>{children}</p>;
}
