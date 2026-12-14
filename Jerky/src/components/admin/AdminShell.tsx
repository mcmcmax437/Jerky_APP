"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAccount } from "@/features/auth/actions";
import { Icon } from "@/components/brand/Icon";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

type NavItem = { href: string; label: string; title: string; icon: string; exact?: boolean; count?: number };

/** Phones keep these four in the bottom bar; everything else sits behind "More". */
const phoneTabs = ["dashboard", "orders", "recipes", "batches"] as const;

export function AdminShell({
  locale,
  dict,
  name,
  newOrders,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  name: string;
  newOrders: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMoreOpen(false);
  }

  useEffect(() => {
    if (!moreOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMoreOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const terminal = dict.admin.terminal;
  const short = dict.adminUi.short;
  const base = `/${locale}/admin`;
  const items: Record<keyof typeof short, NavItem> = {
    dashboard: { href: base, label: short.dashboard, title: dict.admin.dashboard, icon: "home-01", exact: true },
    orders: { href: `${base}/orders`, label: short.orders, title: dict.admin.orders, icon: "shopping-bag-01", count: newOrders },
    products: { href: `${base}/products`, label: short.products, title: dict.admin.products, icon: "package" },
    recipes: { href: `${base}/recipes`, label: short.recipes, title: terminal.recipes, icon: "book-02" },
    batches: { href: `${base}/batches`, label: short.batches, title: terminal.batches, icon: "layers-01" },
    warehouse: { href: `${base}/warehouse`, label: short.warehouse, title: terminal.warehouse, icon: "warehouse" },
    costs: { href: `${base}/costs`, label: short.costs, title: terminal.costs, icon: "pie-chart" },
    reviews: { href: `${base}/reviews`, label: short.reviews, title: terminal.reviews, icon: "star" },
    promo: { href: `${base}/promo`, label: short.promo, title: dict.promo.admin.nav, icon: "discount-tag-01" },
    users: { href: `${base}/users`, label: short.users, title: terminal.users, icon: "user-group" },
    support: { href: `${base}/support`, label: short.support, title: terminal.support, icon: "message-01" },
    visitors: { href: `${base}/visitors`, label: short.visitors, title: terminal.visitors, icon: "chart-02" },
    settings: { href: `${base}/settings`, label: short.settings, title: terminal.settings, icon: "settings-01" },
  };
  const list = Object.values(items);
  const isCurrent = (item: NavItem) => (item.exact ? pathname === item.href : pathname.startsWith(item.href));
  const tabs = phoneTabs.map((key) => items[key]);
  const moreCurrent = !tabs.some(isCurrent);
  const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";

  const logout = (
    <form action={logoutAccount}>
      <input type="hidden" name="locale" value={locale} />
      <button type="submit" className={`press flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-linen/70 hover:text-linen ${focusRing}`}>
        <Icon name="logout-01" size={18} />
        {dict.auth.logout}
      </button>
    </form>
  );

  return (
    <div className="admin-ui flex min-h-full flex-1 flex-col bg-graphite text-linen lg:grid lg:min-h-[calc(100vh-4.75rem)] lg:grid-cols-[88px_minmax(0,1fr)]">
      <nav
        aria-label={dict.nav.admin}
        className="hidden border-r border-linen/10 lg:sticky lg:top-[4.75rem] lg:flex lg:h-[calc(100vh-4.75rem)] lg:flex-col lg:items-center lg:gap-1 lg:overflow-y-auto lg:py-4 lg:[scrollbar-width:none]"
      >
        {list.map((item) => {
          const current = isCurrent(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.title}
              aria-current={current ? "page" : undefined}
              className={`press relative flex w-[72px] shrink-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-center text-[11px] leading-tight ${focusRing} ${
                current ? "bg-linen/10 font-medium text-linen" : "text-linen/60 hover:bg-linen/5 hover:text-linen"
              }`}
            >
              {current ? <span aria-hidden="true" className="absolute top-2.5 -left-2 h-6 w-[3px] rounded-full bg-amber" /> : null}
              <span className="relative">
                <Icon name={item.icon} size={20} />
                {item.count ? (
                  <span className="absolute -top-1.5 -right-3 min-w-4 rounded-full bg-linen px-1 text-[10px] leading-4 font-semibold text-graphite">
                    {item.count}
                  </span>
                ) : null}
              </span>
              {item.label}
            </Link>
          );
        })}
        <div className="mt-auto flex flex-col items-center gap-2 pt-3">
          <span title={name} className="flex h-9 w-9 items-center justify-center rounded-full bg-linen/10 text-sm">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <form action={logoutAccount}>
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" aria-label={dict.auth.logout} title={dict.auth.logout} className={`press rounded-lg p-2 text-linen/60 hover:text-linen ${focusRing}`}>
              <Icon name="logout-01" size={18} />
            </button>
          </form>
        </div>
      </nav>

      <div key={pathname} className={`min-w-0 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0 ${pathname === base ? "page-enter" : ""}`}>
        {children}
      </div>

      {moreOpen ? (
        <div className="fixed inset-0 z-[65] bg-black/60 lg:hidden" onClick={() => setMoreOpen(false)}>
          <section
            id="admin-more"
            aria-label={dict.adminUi.menu}
            onClick={(event) => event.stopPropagation()}
            className="absolute inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] grid gap-3 rounded-t-2xl border-t border-linen/10 bg-graphite p-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">{dict.adminUi.menu}</h2>
              <span className="text-sm text-linen/60">{name}</span>
            </div>
            <ul className="grid grid-cols-3 gap-2">
              {list.map((item) => {
                const current = isCurrent(item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      className={`press flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border px-1 text-center text-xs ${focusRing} ${
                        current ? "border-linen/40 bg-linen/10 font-medium" : "border-linen/10 text-linen/75"
                      }`}
                    >
                      <Icon name={item.icon} size={20} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {logout}
          </section>
        </div>
      ) : null}

      <nav
        aria-label={dict.nav.admin}
        className="fixed inset-x-0 bottom-0 z-[66] grid grid-cols-5 border-t border-linen/10 bg-graphite/95 px-1 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
      >
        {tabs.map((item) => {
          const current = isCurrent(item) && !moreOpen;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`press relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] ${focusRing} ${current ? "font-semibold text-linen" : "text-linen/60"}`}
            >
              {current ? <span aria-hidden="true" className="absolute top-0 h-[3px] w-6 rounded-full bg-amber" /> : null}
              <span className="relative">
                <Icon name={item.icon} size={22} />
                {item.count ? (
                  <span className="absolute -top-1.5 -right-3 min-w-4 rounded-full bg-linen px-1 text-[10px] leading-4 font-semibold text-graphite">
                    {item.count}
                  </span>
                ) : null}
              </span>
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="admin-more"
          onClick={() => setMoreOpen((open) => !open)}
          className={`press relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] ${focusRing} ${moreOpen || moreCurrent ? "font-semibold text-linen" : "text-linen/60"}`}
        >
          {moreOpen || moreCurrent ? <span aria-hidden="true" className="absolute top-0 h-[3px] w-6 rounded-full bg-amber" /> : null}
          <Icon name={moreOpen ? "cancel-01" : "more-horizontal"} size={22} />
          {moreOpen ? dict.adminUi.close : dict.adminUi.more}
        </button>
      </nav>
    </div>
  );
}
