import pages from "@/generated/pages.json";
import type { Metadata } from "next";
export type SiteContent = { title: string; description: string; before: string; header: string; main: string; footer: string; after: string };
const content: Record<string, SiteContent> = pages;
export function getPage(route: string): SiteContent | undefined { return content[route]; }
export function requirePage(route: string): SiteContent {
  const page = getPage(route);
  if (!page) throw new Error("Unknown site route: " + route);
  return page;
}
export function pageMetadata(route: string): Metadata {
  const { title, description } = requirePage(route);
  return { title, description };
}
export const projectSlugs = Object.keys(content).filter(route => route.startsWith("works/")).map(route => route.slice(6));
