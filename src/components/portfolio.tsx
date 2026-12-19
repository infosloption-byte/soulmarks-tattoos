"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type MouseEvent, type TouchEvent } from "react";
import type { MediaItem, ProjectCollection } from "@/types/media";
type Selection = { slug: string; name: string; category: string };
type PortfolioState = {
  category: string; setCategory: (value: string) => void;
  selected: Selection | null; open: (value: Selection, button: HTMLButtonElement) => void;
  close: () => void; projects: ProjectCollection;
};
const Context = createContext<PortfolioState | null>(null);
function usePortfolio() {
  const value = useContext(Context);
  if (!value) throw new Error("Portfolio components must be inside PortfolioProvider");
  return value;
}
export function PortfolioProvider({ children, projects }: { children: ReactNode; projects: ProjectCollection }) {
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<Selection | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const open = (value: Selection, button: HTMLButtonElement) => {
    if (!projects[value.slug]?.items.length) { window.location.href = "/works/" + value.slug + "/"; return; }
    trigger.current = button;
    setSelected(value);
  };
  const close = () => { setSelected(null); trigger.current?.focus(); };
  return <Context.Provider value={{ category, setCategory, selected, open, close, projects }}>{children}</Context.Provider>;
}
const filters = [["all","All work"],["blackgrey","Black & grey"],["blackwork","Blackwork"],["fine","Fine line"],["geometry","Geometric"]] as const;
export function PortfolioFilters() {
  const { category, setCategory } = usePortfolio();
  return <div className="filters" role="group" aria-label="Filter tattoo projects">
    {filters.map(([value,label]) => <button key={value} type="button" data-filter={value} aria-pressed={category === value} onClick={() => setCategory(value)}>{label}</button>)}
  </div>;
}
export function PortfolioCard({ className, category, children }: { className: string; category: string; children: ReactNode }) {
  const state = usePortfolio();
  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>("button.tile[data-slug]");
    if (!button || !event.currentTarget.contains(button)) return;
    const { slug, name, cat } = button.dataset;
    if (slug && name && cat) state.open({ slug, name, category: cat }, button);
  };
  return <article className={className} data-cat={category} hidden={state.category !== "all" && state.category !== category} onClick={onClick}>{children}</article>;
}
function label(item: MediaItem) { return item.caption || (item.type === "video" ? "Video" : "Image"); }
function Media({ item, concept, thumb = false }: { item: MediaItem; concept: string | null; thumb?: boolean }) {
  if (item.type === "concept") return <div className="art"><svg viewBox="0 0 240 260" aria-hidden="true" style={{overflow:"hidden"}}><use href={"#" + concept} transform={"translate(120 130) scale(" + (item.zoom || 1) + ") translate(-120 -130)"} /></svg></div>;
  if (item.type === "video" && !thumb) return <video controls playsInline preload="metadata" src={item.src} poster={item.poster}>{item.captions && <track kind="captions" srcLang="en" label="English" src={item.captions}/>}</video>;
  if (item.type === "video" && !item.poster) return <span>▶ VIDEO</span>;
  return <img src={item.type === "video" ? item.poster : item.src} alt={item.alt || item.caption || "Soulmarks artwork"} loading={thumb ? "lazy" : "eager"} decoding="async" width={item.width} height={item.height}/>;
}
export function ProjectPreview() {
  const { selected, projects, close } = usePortfolio();
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const touch = useRef({x:0,y:0});
  const [index, setIndex] = useState(0);
  const project = selected ? projects[selected.slug] : undefined;
  const items = project?.items ?? [];
  const item = items[index];
  const pause = () => stage.current?.querySelector("video")?.pause();
  const move = (n: number) => {
    if (!items.length) return;
    pause();
    setIndex((n + items.length) % items.length);
  };
  useEffect(() => {
    const element = dialog.current;
    if (selected && element && !element.open) {
      element.showModal();
      closeButton.current?.focus();
    }
  }, [selected]);
  const dismiss = () => { pause(); dialog.current?.close(); };
  const onClose = () => { pause(); setIndex(0); close(); };
  const touchStart = (event: TouchEvent) => {
    const point = event.touches[0];
    if (point) touch.current = { x:point.clientX, y:point.clientY };
  };
  const touchEnd = (event: TouchEvent) => {
    const point = event.changedTouches[0];
    if (!point || item?.type === "video") return;
    const dx = point.clientX - touch.current.x, dy = point.clientY - touch.current.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) move(index + (dx < 0 ? 1 : -1));
  };
  return <dialog ref={dialog} className="dialog project-preview" id="detail" aria-labelledby="detailTitle" onClose={onClose} onClick={event => { if (event.target === event.currentTarget) dismiss(); }} onKeyDown={event => {
    if (event.target instanceof Element && event.target.closest("video")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(index + (event.key === "ArrowRight" ? 1 : -1)); }
  }}>
    <button ref={closeButton} className="close" aria-label="Close" onClick={dismiss}>×</button>
    <h3 id="detailTitle">{selected?.name ?? ""}</h3>
    <div className="preview-stage" id="previewStage" ref={stage} onTouchStart={touchStart} onTouchEnd={touchEnd}>
      {item && project && <Media key={selected?.slug + ":" + index} item={item} concept={project.concept}/>}
    </div>
    <div className="preview-navigation">
      <button type="button" className="preview-arrow" id="previewPrev" aria-label="Previous media" disabled={items.length === 1} onClick={() => move(index - 1)}>←</button>
      <p id="previewCount" aria-live="polite">{item ? (index+1) + " / " + items.length + " — " + label(item) : ""}</p>
      <button type="button" className="preview-arrow" id="previewNext" aria-label="Next media" disabled={items.length === 1} onClick={() => move(index + 1)}>→</button>
    </div>
    <div id="previewThumbs" className="preview-thumbs" role="group" aria-label="Project media">
      {project && items.map((entry,i) => <button key={i} type="button" className="preview-thumb" aria-label={"Show " + label(entry)} aria-pressed={index === i} onClick={() => move(i)}><Media item={entry} concept={project.concept} thumb/>{entry.type === "video" && <span className="video-badge">▶ VIDEO</span>}</button>)}
    </div>
    <p id="previewDescription">{selected ? (project?.concept ? "Illustrative concept only. Discuss a custom design with the studio." : "Soulmarks studio work. Explore the project photographs and any available videos.") : ""}</p>
    <div className="actions">
      <a className="btn ghost" id="projectDetail" href={selected ? "/works/" + selected.slug + "/" : "/works/"}>View project ↗</a>
      <a className="btn" id="conceptEnquiry" href={selected ? "/contact/?concept=" + encodeURIComponent(selected.name) + "&style=" + encodeURIComponent(selected.category) + "#book" : "/contact/#book"}>{selected && !project?.concept ? "Enquire about this tattoo ↗" : "Enquire about this concept ↗"}</a>
    </div>
  </dialog>;
}
