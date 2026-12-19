import type { NextConfig } from "next";
const config: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  // All public pages are statically generated; no custom backend.
};
export default config;
