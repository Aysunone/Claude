import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
const supabase = process.env.SUPABASE_URL ? [new URL("/storage/v1/object/public/**", process.env.SUPABASE_URL)] : [];
const config: NextConfig = {
  poweredByHeader: false,
  // The build checks the site itself; `npm run typecheck` also covers scripts and tests.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  devIndicators: false,
  images: { formats: ["image/webp"], qualities: [75, 85], localPatterns: [{ pathname: "/art/**" }, { pathname: "/media/**" }], remotePatterns: supabase, minimumCacheTTL: 2678400, deviceSizes: [420, 640, 828, 1080, 1440, 1920, 2400] },
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  serverExternalPackages: ["pg", "sharp", "nodemailer"],
  async headers() {
    const https = (process.env.SITE_URL ?? "").startsWith("https://");
    return [
      { source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "DENY" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), microphone=(self)" }, { key: "Cross-Origin-Opener-Policy", value: "same-origin" }, { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
        ...(https ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
      ] },
      { source: "/art/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
    ];
  },
};
export default createNextIntlPlugin("./src/i18n/request.ts")(config);
