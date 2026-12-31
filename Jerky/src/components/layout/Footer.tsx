import Link from "next/link";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";
import { LogoLockup } from "@/components/brand/LogoLockup";
import { Container } from "./Container";

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const links = [
    { href: `/${locale}/chat`, label: dict.chat.title },
    { href: `/${locale}/faq`, label: dict.nav.faq },
    { href: `/${locale}/privacy`, label: dict.footer.privacy },
    { href: `/${locale}/terms`, label: dict.footer.terms },
  ];

  return (
    <footer className="border-t border-bone/12 bg-coal text-bone">
      <Container className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col items-start gap-4">
          <LogoLockup />
          <p className="text-sm text-ash">{dict.footer.tagline}</p>
        </div>
        <nav aria-label={dict.footer.label} className="-mx-3 flex flex-wrap text-sm text-ash">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="press inline-flex h-11 items-center px-3 hover:text-bone focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-copper"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </Container>
    </footer>
  );
}
