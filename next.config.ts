import type { NextConfig } from "next";
const config: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  images: { qualities: [75, 85], formats: ["image/webp"] },
  // All public pages are statically generated; no custom backend.
};
export default config;
