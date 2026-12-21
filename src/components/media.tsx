"use client";
import Image from "next/image";
import { useState } from "react";
import type { MediaItem } from "@/types/media";

import { mediaSizes } from "@/lib/media-sizes";
type PhotoProps = { src: string; alt: string; width: number; height: number; sizes: string; loading?: "lazy" | "eager"; onLoad?: () => void; onError?: () => void; };
export function OptimizedPhoto({src, alt, width, height, sizes, loading = "lazy", onLoad, onError}: PhotoProps) {
  // If the optimizer is unavailable, retain the original approved file.
  const [failed, setFailed] = useState(false);
  if (failed) return <img src={src} alt={alt} width={width} height={height} loading={loading} decoding="async" data-original-src={src} onLoad={onLoad} onError={onError}/>;
  return <Image src={src} alt={alt} width={width} height={height} sizes={sizes} quality={85} loading={loading} decoding="async" data-original-src={src} onLoad={onLoad} onError={() => setFailed(true)}/>;
}
export function mediaLabel(item: MediaItem) { return item.caption || (item.type === "video" ? "Video" : "Image"); }
export function Media({ item, concept, thumb = false, sizes = mediaSizes.preview, onImageLoad, onImageError }: {
  item: MediaItem; concept: string | null; thumb?: boolean; sizes?: string;
  onImageLoad?: () => void; onImageError?: () => void;
}) {
  if (item.type === "concept") return <div className="art"><svg viewBox="0 0 240 260" aria-hidden="true" style={{overflow:"hidden"}}><use href={"#" + concept} transform={"translate(120 130) scale(" + (item.zoom || 1) + ") translate(-120 -130)"}/></svg></div>;
  if (item.type === "video" && !thumb) return <video aria-label={mediaLabel(item)} controls playsInline preload="none" src={item.src} poster={item.poster}>{item.captions && <track kind="captions" srcLang="en" label="English" src={item.captions}/>}</video>;
  if (item.type === "video" && !item.poster) return <span>▶ VIDEO</span>;
  const src = item.type === "video" ? item.poster : item.src;
  const alt = item.alt || item.caption || "Soulmarks artwork";
  if (src && /^\/media\/[a-zA-Z0-9-]+\.(webp|jpe?g|png)$/i.test(src) && item.width && item.height && item.type === "image")
    return <OptimizedPhoto key={src} src={src} alt={alt} width={item.width} height={item.height} sizes={sizes} loading={thumb ? "lazy" : "eager"} onLoad={onImageLoad} onError={onImageError}/>;
  return <img src={src} alt={alt} loading={thumb ? "lazy" : "eager"} decoding="async" width={item.width} height={item.height} onLoad={onImageLoad} onError={onImageError}/>;
}
