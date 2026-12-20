import "server-only";

import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { getAdminConfig } from "@/lib/admin/config";
import { portfolioOrder, projectInfo } from "@/lib/seo";
import media from "@/generated/media.json";
import type { ProjectCollection } from "@/types/media";
import { homepageProjectLimit, portfolioTag, type Category, type PortfolioRecord, type PublicProject } from "./model";

const collection = media.projects as ProjectCollection;
const originalCategories: Category[] = ["blackgrey", "blackwork", "blackwork", "fine", "geometry"];

export const originalProjects: PublicProject[] = portfolioOrder.map((slug, position) => ({
  slug,
  position,
  original: true,
  title: projectInfo[slug].name,
  description: projectInfo[slug].description,
  category: originalCategories[position],
  real: projectInfo[slug].real,
  concept: collection[slug].concept,
  media: collection[slug].items,
  coverIndex: 0,
  order: position,
}));

export function getPublicClient() {
  const config = getAdminConfig();
  if (!config) return null;
  return createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const getHomepagePicks = cache(async (): Promise<string[]> => {
  const defaults = portfolioOrder.slice(0, homepageProjectLimit);
  const config = getAdminConfig();
  if (!config) return defaults;

  const endpoint = new URL("/rest/v1/soulmarks_homepage?select=featured&id=eq.1", config.url);
  try {
    const response = await fetch(endpoint, {
      headers: { apikey: config.key },
      next: { tags: [portfolioTag], revalidate: 60 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return defaults;
    const rows: { featured: string[] }[] = await response.json();
    return rows[0]?.featured ?? defaults;
  } catch {
    return defaults;
  }
});

export const getPublicPortfolio = cache(async (): Promise<PublicProject[]> => {
  const config = getAdminConfig();
  if (!config) return originalProjects;

  const endpoint = new URL("/rest/v1/soulmarks_portfolio", config.url);
  endpoint.searchParams.set("select", "slug,position,live");
  const response = await fetch(endpoint, {
    headers: { apikey: config.key },
    next: { tags: [portfolioTag], revalidate: 60 },
    signal: AbortSignal.timeout(5000),
  });
  // An outage must never resurrect archived projects from the source fixtures.
  if (!response.ok) throw new Error("The published portfolio could not be loaded.");

  const rows: Pick<PortfolioRecord, "slug" | "position" | "live">[] = await response.json();
  const entries = new Map(originalProjects.map(project => [project.slug, project]));
  for (const row of rows) {
    if (!row.live) continue;
    if ("archived" in row.live) entries.delete(row.slug);
    else entries.set(row.slug, { ...row.live, slug: row.slug, position: row.position, original: false });
  }
  return [...entries.values()].sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));

});

export function asProjectCollection(portfolio: PublicProject[]): ProjectCollection {
  return Object.fromEntries(portfolio.map(project => [
    project.slug,
    { concept: project.concept, items: project.media },
  ]));
}
