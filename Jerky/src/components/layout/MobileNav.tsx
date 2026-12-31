"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/brand/Icon";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";
import { LanguageSwitcher } from "@/components/brand/LanguageSwitcher";
import { useCart } from "@/features/cart/cart-context";

const links = [
  { href: "/shop", key: "shop" },
  { href: "/our-story", key: "story" },
  { href: "/faq", key: "faq" },
  { href: "/contact", key: "contact" },
] as const;

export function MobileNav({
  locale,
  dict,
  role,
}: {
  locale: Locale;
  dict: Dictionary;
  role: "CUSTOMER" | "ADMIN" | null;
}) {
  const [open, setOpen] = useState(false);
  const { count } = useCart();

  return (
    <div className="-ml-3 lg:hidden">
      <button
        type="button"
        className="inline-flex h-11 w-11 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <Icon name="cancel-01" size={18} /> : <Icon name="menu-01" size={18} />}
        <span className="sr-only">{open ? dict.nav.closeMenu : dict.nav.openMenu}</span>
      </button>
      {open ? (
        <div id="mobile-menu" className="fixed inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-bone/12 bg-coal">
          <nav aria-label={dict.nav.primary} className="rise flex flex-col px-5 py-4">
            {links.map((item) => (
              <Link
                key={item.href}
                href={`/${locale}${item.href}`}
                className="press border-b border-bone/12 py-4 pack-type font-display text-xl"
                onClick={() => setOpen(false)}
              >
                {dict.nav[item.key]}
              </Link>
            ))}
            <div className="flex items-center justify-between py-4">
              <LanguageSwitcher locale={locale} label={dict.nav.language} />
            </div>
            <Link
              href={role === "ADMIN" ? `/${locale}/admin` : `/${locale}/account`}
              className="press border-b border-bone/12 py-4 pack-type font-display text-xl"
              onClick={() => setOpen(false)}
            >
              {role === "ADMIN" ? dict.nav.admin : dict.nav.account}
            </Link>
            <button
              type="button"
              className="press py-4 text-left pack-type font-display text-xl"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new Event("jerky-cart-open"));
              }}
            >
              {dict.nav.cart}
              {count > 0 ? ` (${count})` : ""}
            </button>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
