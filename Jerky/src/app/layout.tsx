import type { Metadata, Viewport } from "next";
import { EB_Garamond, Onest } from "next/font/google";
import { headers } from "next/headers";
import Script from "next/script";
import "./globals.css";
import { siteIndexable, siteOrigin } from "@/lib/site";

// Flavor names on the pack are set in the same kind of old-style serif.
const display = EB_Garamond({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500"],
  variable: "--font-garamond",
  display: "swap",
});

const sans = Onest({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-onest",
  display: "swap",
});

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteOrigin()),
    title: {
      default: "JERKY",
      template: "%s · JERKY",
    },
    // Closed to search engines until SITE_INDEXABLE=1 (see lib/site.ts).
    robots: siteIndexable() ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  themeColor: "#110f0e",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const headerList = await headers();
  const locale = headerList.get("x-locale") ?? "pl";

  return (
    <html lang={locale} data-scroll-behavior="smooth" className={`${display.variable} ${sans.variable}`}>
      <body className="min-h-screen bg-coal font-sans text-bone antialiased">
        <Script id="lock-page-pinch" strategy="beforeInteractive">
          {`document.addEventListener("gesturestart",function(event){event.preventDefault()},{passive:false});document.addEventListener("gesturechange",function(event){event.preventDefault()},{passive:false});`}
        </Script>
        {children}
      </body>
    </html>
  );
}
