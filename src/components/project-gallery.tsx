"use client";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode, type TouchEvent } from "react";
import { Media, mediaLabel as label } from "@/components/media";
import { mediaSizes } from "@/lib/media-sizes";
import type { MediaItem, ProjectMedia } from "@/types/media";
type Status = { text: string; url?: string; kind?: "copy" | "external" };
const blank: Status = { text: "" };
function safeURL(source?: string) {
  if (!source) return null;
  try { const u = new URL(source, "https://soulmarks-tattoos.vercel.app"); return ["http:", "https:"].includes(u.protocol) ? u : null; } catch { return null; }
}
function filename(src: string) { return safeURL(src)?.pathname.split("/").pop() || "soulmarks-media"; }
function StatusLine({ id, value }: { id: string; value: Status }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if(value.kind === "copy") { input.current?.focus(); input.current?.select(); } }, [value]);
  return <p className="media-status" id={id} role="status">{value.text}{value.kind === "copy" && <input ref={input} readOnly value={value.url || ""} aria-label="Shareable media link"/>}{value.kind === "external" && <a href={value.url} target="_blank" rel="noopener">Open original media</a>}</p>;
}
function Download({ id, item, setStatus }: {id: string; item: MediaItem; setStatus: (s: Status) => void}) {
  const u = safeURL(item.src);
  const enabled = Boolean(u && item.src && item.download !== false);
  const external = Boolean(item.src && !item.src.startsWith("/"));
  async function download(event: MouseEvent<HTMLAnchorElement>) {
    if (!enabled || !u) { event.preventDefault(); return; }
    const target = new URL(item.src!, window.location.origin);
    if (target.origin === window.location.origin) return;
    event.preventDefault();
    try {
      const response = await fetch(target.href, {mode:"cors"});
      if (!response.ok) throw new Error("Download unavailable");
      const blob = await response.blob(), url = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = url; link.download = filename(item.src!);
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url),30000);
      setStatus({text:"Download prepared."});
    } catch { setStatus({text:"Direct download unavailable from this host. ",url:target.href,kind:"external"}); }
  }
  return <a className="btn ghost" id={id} hidden={!enabled} href={enabled ? item.downloadHref ?? item.src : undefined} download={enabled ? filename(item.src!) : undefined} target={external ? "_blank" : undefined} rel={external ? "noopener" : undefined} onClick={download}>Download ↓</a>;
}
export function ProjectGallery({ slug, project, kicker, children }: {slug: string; project: ProjectMedia; kicker: string; children: ReactNode}) {
  const items = project.items;
  const [index,setIndex] = useState(0);
  const [open,setOpen] = useState(false);
  const [status,setStatus] = useState<Status>(blank);
  const [fullStatus,setFullStatus] = useState<Status>(blank);
  const stage = useRef<HTMLDivElement>(null);
  const full = useRef<HTMLDialogElement>(null);
  const fullContent = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const touch = useRef({x:0,y:0});
  const item = items[index] || items[0];
  const ratio = item.type === "video" ? 16/9 : item.width && item.height ? item.width/item.height : 4/3;
  const stageStyle = { "--media-ratio": ratio } as CSSProperties;
  const pause = () => { stage.current?.querySelector("video")?.pause(); fullContent.current?.querySelector("video")?.pause(); };
  function move(n: number) { pause(); setIndex((n+items.length)%items.length); setStatus(blank); setFullStatus(blank); }
  function openViewer(n?: number) {
    if(open) return;
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    pause();
    if(n !== undefined) move(n);
    setFullStatus(blank);
    setOpen(true);
  }
  useEffect(() => {
    const requested = Number(new URLSearchParams(window.location.search).get("media"));
    if (Number.isInteger(requested) && requested >= 1 && requested <= items.length) {
      setIndex(requested-1); setOpen(true);
    }
  }, [items.length]);
  useEffect(() => {
    const dialog = full.current;
    if(open && dialog && !dialog.open) { dialog.showModal(); closeButton.current?.focus(); }
  }, [open]);
  function dismiss() { pause(); full.current?.close(); }
  function onClose() { pause(); setOpen(false); setFullStatus(blank); (returnFocus.current || document.getElementById("zoomMedia"))?.focus(); }
  function keys(event: KeyboardEvent) {
    if(event.target instanceof Element && event.target.closest("video,input,textarea,select")) return;
    if(event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(index + (event.key === "ArrowRight" ? 1 : -1)); }
  }
  function touchStart(event: TouchEvent) { const p=event.touches[0]; if(p) touch.current={x:p.clientX,y:p.clientY}; }
  function touchEnd(event: TouchEvent) {
    const p=event.changedTouches[0]; if(!p || item.type === "video") return;
    const dx=p.clientX-touch.current.x,dy=p.clientY-touch.current.y;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5) move(index+(dx<0?1:-1));
  }
  async function share(isFull: boolean) {
    const set = isFull ? setFullStatus : setStatus;
    const url = new URL(window.location.pathname,window.location.origin);
    url.searchParams.set("media",String(index+1));
    const href=url.href,title=document.title+" — "+label(item);
    try { if(navigator.share) { await navigator.share({title,url:href}); return; } } catch(e) { if(e instanceof Error && e.name==="AbortError") return; }
    try { await navigator.clipboard.writeText(href); set({text:"Media link copied."}); }
    catch { set({text:"Copy this link: ",kind:"copy",url:href}); }
  }
  return <>
    <section className="wrap section project-layout" data-project={slug} onKeyDown={keys}>
      <div>
        <div className="media-stage" style={stageStyle}><div id="stageContent" ref={stage} role={item.type !== "video" ? "button" : undefined} tabIndex={item.type !== "video" ? 0 : undefined} aria-label={item.type !== "video" ? "Enlarge "+label(item) : undefined} onKeyDown={event => { if(item.type !== "video" && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); event.stopPropagation(); openViewer(); } }} onClick={() => {if(item.type !== "video") openViewer();}} onTouchStart={touchStart} onTouchEnd={touchEnd}>
          <Media key={index} item={item} concept={project.concept} sizes={mediaSizes.stage}/>
        </div><button id="zoomMedia" className="zoom-media" aria-label={item.type === "video" ? "Open video viewer" : "Enlarge image"} onClick={() => openViewer()}>⤢</button></div>
        <div className="media-tools"><button id="prevMedia" aria-label="Previous media" onClick={() => move(index-1)}>←</button><span className="media-count" id="mediaCount" aria-live="polite">{String(index+1).padStart(2,"0")} / {String(items.length).padStart(2,"0")} — {label(item)}</span><button id="nextMedia" aria-label="Next media" onClick={() => move(index+1)}>→</button></div>
        <div className="media-actions"><button type="button" className="btn ghost" id="shareMedia" onClick={() => share(false)}>Share media ↗</button><Download id="downloadMedia" item={item} setStatus={setStatus}/></div>
        <StatusLine id="mediaStatus" value={status}/>
        <div className="eyebrow gallery-kicker">{kicker}</div>
        <div className="thumbs" id="thumbs" role="group" aria-label="Project media thumbnails">{items.map((entry,i)=><button key={i} type="button" className="thumb media-thumb" data-type={entry.type} aria-label={entry.type==="video"?undefined:"View "+label(entry)} aria-pressed={index===i} onClick={()=>openViewer(i)}><Media item={entry} concept={project.concept} thumb sizes={mediaSizes.detailThumb}/>{entry.type==="video" && <span className="video-badge">▶ VIDEO</span>}<span className="thumb-caption">{label(entry)}</span></button>)}</div>
      </div>
      {children}
    </section>
    <dialog ref={full} className="dialog media-full" id="mediaFull" aria-labelledby="fullTitle" onClose={onClose} onCancel={pause} onClick={e=>{if(e.target===e.currentTarget)dismiss();}} onKeyDown={keys}>
      <button ref={closeButton} className="close" aria-label="Close" onClick={dismiss}>×</button><h3 id="fullTitle">{open ? label(item) : ""}</h3>
      <div id="fullContent" ref={fullContent} onTouchStart={touchStart} onTouchEnd={touchEnd}>{open && <Media key={index} item={item} concept={project.concept} sizes={mediaSizes.full}/>}</div>
      <div className="media-tools"><button type="button" id="fullPrev" aria-label="Previous media" onClick={()=>move(index-1)}>←</button><span id="fullCount" className="media-count" aria-live="polite">{open ? (index+1)+" / "+items.length : ""}</span><button type="button" id="fullNext" aria-label="Next media" onClick={()=>move(index+1)}>→</button></div>
      <div className="media-actions"><button type="button" className="btn ghost" id="fullShare" onClick={()=>share(true)}>Share media ↗</button><Download id="fullDownload" item={item} setStatus={setFullStatus}/></div><StatusLine id="fullStatus" value={fullStatus}/>
    </dialog>
  </>;
}
