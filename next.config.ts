import type { NextConfig } from "next";
const config: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  images: { qualities: [75, 85], formats: ["image/webp"] },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      ...["works","studio","process","contact"].map(route => ({source: "/" + route + "/index.html", destination: "/" + route + "/", permanent:true})),
      { source: "/works/:slug/index.html", destination: "/works/:slug/", permanent: true },
    ];
  },
  // All public pages are statically generated; no custom backend.
};
export default config;
