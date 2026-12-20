import pages from "@/generated/pages.json";
import type { Metadata } from "next";
import { canonicalURL, isPreview, seoFor, siteInfo } from "@/lib/seo";
export type SiteContent = { title: string; description: string; before: string; header: string; main: string; footer: string; after: string };
const content: Record<string, SiteContent> = pages;
export function getPage(route: string): SiteContent | undefined { return content[route]; }
export function requirePage(route: string): SiteContent {
  const page = getPage(route);
  if (!page) throw new Error("Unknown site route: " + route);
  return page;
}
export function pageMetadata(route: string): Metadata {
  const { title, description, image } = seoFor(route, requirePage(route));
  const url = canonicalURL(route);
  return {
    title, description,
    alternates: { canonical: url, types: { "text/markdown": siteInfo.origin + "/ai/" + (route ? route.replace(/\//g,"-") + ".md" : "home.md") } },
    robots: isPreview ? { index: false, follow: false } : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    openGraph: { type: "website", locale: "en_NZ", siteName: siteInfo.name, url, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{url:image.url,alt:image.alt}] },
  };
}
export const projectSlugs = Object.keys(content).filter(route => route.startsWith("works/")).map(route => route.slice(6));

export const siteRoutes = Object.keys(content);
