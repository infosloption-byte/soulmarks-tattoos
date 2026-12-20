import type { MetadataRoute } from "next";
import { isPreview, siteInfo } from "@/lib/seo";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: siteInfo.origin + "/sitemap.xml" };
}
