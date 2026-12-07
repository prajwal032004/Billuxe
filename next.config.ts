import type { NextConfig } from "next";
const config: NextConfig = {
  serverExternalPackages: ["puppeteer-core"],
  // The PDF route reads fonts from disk, so they must travel with the server bundle.
  outputFileTracingIncludes: { "/api/pdf": ["./public/fonts/**/*"] },
  headers: async () => [
    { source: "/fonts/:file*.woff2", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }] },
  ],
};
export default config;
