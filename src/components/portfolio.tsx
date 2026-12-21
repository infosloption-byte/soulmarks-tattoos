"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type MouseEvent } from "react";
import type { ProjectCollection } from "@/types/media";
import { Media, mediaLabel as label } from "@/components/media";
import { mediaSizes } from "@/lib/media-sizes";
import MediaPlayback, { useMediaLikes, type MediaDirection } from "./media-playback";
import styles from "./studio-stories.module.css";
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
export function PortfolioFilters({ includeOther = false }: { includeOther?: boolean }) {
  const { category, setCategory, projects } = usePortfolio();
  const options = includeOther ? [...filters, ["other", "Other / custom"] as const] : filters;
  const count = category === "all" ? Object.keys(projects).length : undefined;
  return <div className="filters" role="group" aria-label="Filter tattoo projects">
    {options.map(([value,label]) => <button key={value} type="button" data-filter={value} aria-pressed={category === value} onClick={() => setCategory(value)}>{label}</button>)}
    <span className="a11y-status" role="status" aria-live="polite">{category === "all" ? "Showing all "+count+" projects" : "Showing "+(options.find(([value])=>value===category)?.[1] || category)+" projects"}</span>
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
export function ProjectPreview() {
  const { selected, projects, close } = usePortfolio();
  const dialog = useRef<HTMLDialogElement>(null);
  const [{ index, direction }, setFrame] = useState<{ index: number; direction: MediaDirection }>({ index: 0, direction: "open" });
  const [muted, setMuted] = useState(true);
  const { likes, toggle } = useMediaLikes("soulmarks-project-media-likes");
  const project = selected ? projects[selected.slug] : undefined;
  const items = project?.items ?? [];
  const item = items[index];
  const isOpen = Boolean(selected);

  useEffect(() => {
    const element = dialog.current;
    if (!isOpen || !element) return;
    if (!element.open) element.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [isOpen]);

  function selectFrame(next: number) {
    if (next >= 0 && next < items.length && next !== index) {
      setFrame({ index: next, direction: next < index ? "backward" : "forward" });
    }
  }

  function dismiss() {
    dialog.current?.close();
  }

  return <dialog ref={dialog} className={`${styles.dialog} ${styles.projectDialog}`} id="detail"
    aria-label={selected ? "Project preview: " + selected.name : "Project preview"}
    onClose={() => { setFrame({ index: 0, direction: "open" }); setMuted(true); close(); }}
    onClick={event => { if (event.target === event.currentTarget) dismiss(); }}
    onKeyDown={event => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        selectFrame(index + (event.key === "ArrowRight" ? 1 : -1));
      }
    }}>
    {selected && project && item && <>
      <div className={styles.wordmark} aria-hidden="true">SOULMARKS <span>TATTOO PORTFOLIO</span></div>
      <MediaPlayback key={selected.slug + ":" + index} title={selected.name} item={item} concept={project.concept}
        shareHref={`/works/${selected.slug}/?media=${index + 1}`} project
        direction={direction} index={index} total={items.length} muted={muted} onMute={setMuted}
        liked={likes.includes(selected.slug + ":" + (item.src ?? index))}
        onLike={() => toggle(selected.slug + ":" + (item.src ?? index))}
        onClose={dismiss} onMove={offset => selectFrame(index + offset)}
        onAdvance={() => index + 1 < items.length ? selectFrame(index + 1) : dismiss()}>
        {items.length > 1 && <div id="previewThumbs" className={styles.projectThumbs} role="group" aria-label="Project media">
          {items.map((entry, i) => <button key={i} type="button" aria-label={`Show media ${i + 1}: ${label(entry)}`}
            aria-pressed={index === i} onClick={() => selectFrame(i)}>
            <Media item={entry} concept={project.concept} thumb sizes={mediaSizes.previewThumb}/>
          </button>)}
        </div>}
        {project.concept && <p className={styles.caption}>Illustrative concept.</p>}
        <div className={styles.projectLinks}>
          <a id="projectDetail" href={`/works/${selected.slug}/`}>View project ↗</a>
          <a id="conceptEnquiry" href={"/contact/?concept=" + encodeURIComponent(selected.name) + "&style=" + encodeURIComponent(selected.category) + "#book"}>
            {project.concept ? "Enquire about this concept ↗" : "Enquire about this tattoo ↗"}
          </a>
        </div>
      </MediaPlayback>
    </>}
  </dialog>;
}
