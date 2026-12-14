import type { ReactNode } from "react";

/** Shared styles for the plain server-rendered admin forms. */
export const fieldClass =
  // Phones get 16px text (smaller text makes iOS zoom in on focus) and taller fields for fingers.
  "mt-2 w-full rounded-xl border border-linen/15 bg-graphite px-3 py-3 text-base font-normal normal-case tracking-normal text-linen outline-none placeholder:text-linen/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber sm:py-2 sm:text-sm";
export const labelClass = "text-sm font-medium text-linen/70";
export const buttonClass =
  "press w-fit rounded-xl bg-linen px-5 py-3 text-sm font-medium text-graphite disabled:opacity-40";
export const quietButtonClass = "text-xs text-linen/70 hover:text-linen";
export const tableHeadClass = "text-sm font-medium text-linen/55";

export function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 rounded-xl border border-linen/10 p-4">
      <div>
        <h2 className="text-base text-linen">{title}</h2>
        {hint ? <p className="mt-1 text-sm text-linen/70">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border border-linen/10 px-3 py-2">
      <div className="text-xs font-medium text-linen/55">{label}</div>
      <div className="mt-1 text-lg tabular-nums text-linen">{value}</div>
    </div>
  );
}

export function Notice({ tone, children }: { tone: "ok" | "error"; children: ReactNode }) {
  return <p className={`text-sm ${tone === "ok" ? "text-linen" : "text-danger"}`}>{children}</p>;
}
