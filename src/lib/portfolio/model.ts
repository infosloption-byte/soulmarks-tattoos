import type { MediaItem } from "@/types/media";

export const portfolioTag = "soulmarks-portfolio";
export const homepageProjectLimit = 4;
export const mediaBucket = "soulmarks-portfolio";
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const filePattern = /^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/;
export const categories = {
  blackgrey: "Black & grey",
  blackwork: "Blackwork",
  fine: "Fine line",
  geometry: "Geometric",
  other: "Other",
} as const;
export type Category = keyof typeof categories;

export const uploadTypes = {
  "image/jpeg": { extension: "jpg", type: "image", limit: 12 * 1024 * 1024 },
  "image/png": { extension: "png", type: "image", limit: 12 * 1024 * 1024 },
  "image/webp": { extension: "webp", type: "image", limit: 12 * 1024 * 1024 },
  "video/mp4": { extension: "mp4", type: "video", limit: 50 * 1024 * 1024 },
  "video/webm": { extension: "webm", type: "video", limit: 50 * 1024 * 1024 },
} as const;

export type PortfolioItem = MediaItem & { path?: string };
export type PortfolioContent = {
  title: string;
  tags?: string[];
  description: string;
  category: Category;
  real: boolean;
  concept: string | null;
  media: PortfolioItem[];
  coverIndex: number;
  order: number;
};
export type LiveContent = PortfolioContent | { archived: true };
export type PortfolioRecord = {
  slug: string;
  position: number;
  revision: number;
  draft: PortfolioContent;
  live: LiveContent | null;
};
export type PublicProject = PortfolioContent & {
  slug: string;
  position: number;
  original: boolean;
};

export function isCategory(value: string): value is Category {
  return Object.hasOwn(categories, value);
}

export function isSlug(value: string) {
  return value.length <= 64 && slugPattern.test(value);
}

export function mediaPath(slug: string, file: string) {
  return isSlug(slug) && filePattern.test(file) ? slug + "/" + file : null;
}
