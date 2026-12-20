import type { NextConfig } from "next";
// Static Next.js hydration and existing inline style attributes require inline support.
// Avoid unsafe-eval in production. Preview uses report-only to preserve Vercel tooling.
const production = process.env.VERCEL_ENV === "production" || (!process.env.VERCEL_ENV && process.env.NODE_ENV === "production");
const supabaseHost = process.env.SUPABASE_URL?.match(/^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/)?.[1];
const storageOrigins = supabaseHost
  ? " https://" + supabaseHost + ".supabase.co https://" + supabaseHost + ".storage.supabase.co"
  : "";
const csp = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:", "img-src 'self' data: blob:" + storageOrigins,
  "media-src 'self' blob: data:" + storageOrigins, "connect-src 'self'" + storageOrigins, "object-src 'none'",
  "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'", "frame-src 'none'",
  "worker-src 'self' blob:", "manifest-src 'self'",
].join("; ");
const config: NextConfig = {
  trailingSlash: true,
  // Resolve portfolio visibility before streaming so drafts and archived URLs return HTTP 404.
  htmlLimitedBots: /.*/,
  poweredByHeader: false,
  images: { qualities: [75, 85], formats: ["image/webp"] },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      ...(production ? [{ key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: csp }] :
        [{ key: "Content-Security-Policy-Report-Only", value: csp }]),
    ];
    // These paths are mutable; avoid immutable caching. HTML and SEO resources
    // keep Next.js/Vercel revalidation. Hashed Next assets keep framework defaults.
    const assetCache = [{ key: "Cache-Control", value: "public, max-age=3600, must-revalidate" }];
    return [
      { source: "/:path*", headers: security },
      { source: "/admin/:path*", headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ] },
      { source: "/assets/:path*", headers: assetCache },
      { source: "/media/:path*", headers: assetCache },
    ];
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/book", destination: "/contact/", permanent: true },
      ...["works","studio","process","contact"].map(route => ({source: "/" + route + "/index.html", destination: "/" + route + "/", permanent:true})),
      { source: "/works/:slug/index.html", destination: "/works/:slug/", permanent: true },
    ];
  },
  // Public pages are statically generated. Admin routes verify access on the server.
};
export default config;
