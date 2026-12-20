import type { MetadataRoute } from "next";
import { siteRoutes } from "@/lib/site-content";
import { canonicalURL } from "@/lib/seo";
import { getPublicPortfolio } from "@/lib/portfolio/public";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = siteRoutes.filter(route => !route.startsWith("works/"));
  const portfolio = await getPublicPortfolio();
  return [...routes, ...portfolio.map(project => "works/" + project.slug)].map(route => ({ url: canonicalURL(route) }));
}
