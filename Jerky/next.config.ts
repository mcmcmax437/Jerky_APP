import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Umami analytics, when configured (see src/lib/analytics.ts), loads its script from and reports to its own host.
const analyticsOrigin = (() => {
  try {
    return process.env.UMAMI_SCRIPT_URL && process.env.UMAMI_WEBSITE_ID ? new URL(process.env.UMAMI_SCRIPT_URL).origin : "";
  } catch {
    return "";
  }
})();
const analytics = analyticsOrigin ? ` ${analyticsOrigin}` : "";

// Next.js inlines small bootstrap scripts and styles, so 'unsafe-inline' stays for now.
// Icons come from the Hugeicons CDN (see app/layout.tsx). The QR scanner reads the camera into a blob: URL. Dev mode needs eval for fast refresh.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${analytics}`,
  "style-src 'self' 'unsafe-inline' https://use.hugeicons.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data: https://*.hugeicons.com",
  `connect-src 'self'${isDev ? " ws:" : ""}${analytics}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // The deploy builds into .next-new while the old build keeps serving (deploy/remote-update.sh).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  agentRules: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-mariadb", "mariadb"],
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
        ],
      },
    ];
  },
};

export default nextConfig;
