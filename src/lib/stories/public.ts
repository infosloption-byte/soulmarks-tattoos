import "server-only";

import { getAdminConfig } from "@/lib/admin/config";
import { storiesTag, type Story } from "./model";

export async function getStories(): Promise<Story[]> {
  const config = getAdminConfig();
  if (!config) return [];
  const url = new URL("/rest/v1/soulmarks_stories", config.url);
  url.searchParams.set("select", "id,title,caption,file,kind,published_at");
  url.searchParams.set("order", "published_at.desc,id");
  try {
    const response = await fetch(url, {
      headers: { apikey: config.key },
      next: { tags: [storiesTag], revalidate: 60 },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) return await response.json() as Story[];
    console.error("Studio stories could not be loaded", response.status);
  } catch {
    console.error("Studio stories could not be loaded");
  }
  return [];
}
