export type MediaItem = {
  type: "image" | "video" | "concept";
  src?: string;
  alt?: string;
  caption?: string;
  poster?: string;
  captions?: string;
  width?: number;
  height?: number;
  zoom?: number;
  download?: boolean;
};
export type ProjectMedia = { concept: string | null; items: MediaItem[] };
export type ProjectCollection = Record<string, ProjectMedia>;
