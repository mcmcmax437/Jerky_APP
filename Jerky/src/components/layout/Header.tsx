import Link from "next/link";
import { Icon } from "@/components/brand/Icon";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";
import { LanguageSwitcher } from "@/components/brand/LanguageSwitcher";
import { LogoLockup } from "@/components/brand/LogoLockup";
import { CartLink } from "@/components/cart/CartLink";
import { Container } from "./Container";
import { MobileNav } from "./MobileNav";
import { SiteNav } from "./SiteNav";

export function Header({
  locale,
  dict,
  role,
}: {
  locale: Locale;
  dict: Dictionary;
  role: "CUSTOMER" | "ADMIN" | null;
}) {
  return (
    <header className="sticky top-0 z-50 bg-coal text-bone">
      <Container className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 lg:h-[4.75rem]">
        <div className="flex items-center">
          <MobileNav locale={locale} dict={dict} role={role} />
          <SiteNav locale={locale} dict={dict} />
        </div>
        <Link
          href={`/${locale}`}
          aria-label={dict.nav.home}
          className="flex h-14 items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper"
        >
          <LogoLockup />
        </Link>
        <div className="-mr-3 flex items-center justify-end gap-1 sm:gap-3">
          <div className="hidden lg:block">
            <LanguageSwitcher locale={locale} label={dict.nav.language} />
          </div>
          <Link
            href={role === "ADMIN" ? `/${locale}/admin` : `/${locale}/account`}
            aria-label={role === "ADMIN" ? dict.nav.admin : dict.nav.account}
            className="press hidden h-11 w-11 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper sm:inline-flex"
          >
            <Icon name="user" size={18} />
          </Link>
          <CartLink
            locale={locale}
            label={dict.nav.cart}
            addedLabel={dict.product.added}
            title={dict.cart.title}
            emptyLabel={dict.cart.empty}
            quantityLabel={dict.cart.quantity}
            comingSoon={dict.price.comingSoon}
            totalLabel={dict.cart.total}
            viewLabel={dict.cart.view}
            toShopLabel={dict.cart.toShop}
            closeLabel={dict.cart.close}
            removeLabel={dict.cart.remove}
          />
        </div>
      </Container>
    </header>
  );
}
