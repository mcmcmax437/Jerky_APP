import type { ReactNode } from "react";
import Link from "next/link";

export function AdminPage({
  title,
  lede,
  action,
  back,
  phoneTitleOnly = false,
  children,
}: {
  title: string;
  lede?: string;
  action?: ReactNode;
  back?: { href: string; label: string };
  /** On phones, leave out the lede and the action so the content starts higher. */
  phoneTitleOnly?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
      {back ? (
        <Link href={back.href} className="press mb-4 inline-flex items-center gap-2 text-sm text-linen">
          <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4">
            <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight break-words sm:text-[34px]">{title}</h1>
          {lede ? <p className={`mt-2 text-sm text-linen/70 ${phoneTitleOnly ? "max-sm:hidden" : ""}`}>{lede}</p> : null}
        </div>
        {phoneTitleOnly && action ? <div className="max-sm:hidden">{action}</div> : action}
      </div>
      {children ? <div className={`${phoneTitleOnly ? "mt-4 sm:mt-6" : "mt-6"} grid grid-cols-[minmax(0,1fr)] gap-4`}>{children}</div> : null}
    </div>
  );
}
