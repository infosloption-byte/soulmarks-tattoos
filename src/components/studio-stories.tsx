"use client";

import { useEffect, useRef, useState } from "react";
import { isLiveStory, storyLifetime, type Story } from "@/lib/stories/model";
import styles from "./studio-stories.module.css";

const source = (story: Story) => "/story-media/" + story.file + "/";

export function StudioStories({ stories, initialTime }: { stories: Story[]; initialTime: number }) {
  const [now, setNow] = useState(initialTime);
  const [selected, setSelected] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const strip = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const live = stories.filter(story => isLiveStory(story, now));
  const index = live.findIndex(story => story.id === selected);
  const active = live[index];
  const nextExpiration = live.reduce((earliest, story) =>
    Math.min(earliest, Date.parse(story.published_at ?? "") + storyLifetime), Infinity);

  useEffect(() => { setNow(Date.now()); }, [stories]);

  useEffect(() => {
    if (!Number.isFinite(nextExpiration)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, nextExpiration - Date.now() + 50));
    return () => window.clearTimeout(timer);
  }, [nextExpiration]);

  useEffect(() => {
    if (selected && !active && dialog.current?.open) dialog.current.close();
  }, [selected, active]);

  function select(story: Story) {
    setFailed(false);
    setSelected(story.id);
    if (!dialog.current?.open) dialog.current?.showModal();
  }

  function move(offset: number) {
    const next = live[index + offset];
    if (next) select(next);
  }

  function scroll(direction: number) {
    const row = strip.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.75, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return <section className={`wrap section ${styles.section}`} id="stories" aria-labelledby="stories-title">
    <div className={`secthead ${styles.header}`}>
      <div><div className="eyebrow">02 / Studio updates</div><h2 className="inline-title" id="stories-title">Studio <em>stories.</em></h2></div>
      <p>See what’s happening at Soulmarks, from fresh ink to moments behind the scenes.</p>
    </div>
    {live.length ? <div className={styles.rail}>
      <ul ref={strip} className={styles.strip}>
        {live.map(story => <li key={story.id}>
          <button type="button" className={styles.card} aria-haspopup="dialog" aria-label={"Open story: " + story.title} onClick={() => select(story)}>
            <span className={styles.cover}>
              {story.kind === "video" ? <><video src={source(story) + "#t=0.1"} preload="metadata" muted playsInline aria-hidden="true"/>
                <span className={styles.play} aria-hidden="true">▶</span></> :
                <img src={source(story)} alt="" loading="lazy" decoding="async"/>}
            </span>
            <span className={styles.cardTitle}>{story.title}</span>
          </button>
        </li>)}
      </ul>
      {live.length > 1 && <div className={styles.scrollControls}>
        <button type="button" aria-label="Scroll stories left" onClick={() => scroll(-1)}>←</button>
        <button type="button" aria-label="Scroll stories right" onClick={() => scroll(1)}>→</button>
      </div>}
    </div> : <p className={styles.empty}>No studio stories are live right now.</p>}
    <dialog ref={dialog} className={styles.dialog} aria-label="Studio story"
      onClose={() => setSelected(null)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onKeyDown={event => {
        if (event.target instanceof HTMLVideoElement) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      {active && <div className={styles.viewer}>
        <div className={styles.viewerHeader}>
          <div><p aria-live="polite">Story {index + 1} of {live.length}</p><h3>{active.title}</h3></div>
          <button className={styles.viewerButton} type="button" aria-label="Close story" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <div className={styles.stage}>
          {failed ? <p role="status">This story is no longer available.</p> : active.kind === "video"
            ? <video key={active.id} src={source(active)} controls playsInline autoPlay aria-label={active.title} onError={() => setFailed(true)}/>
            : <img key={active.id} src={source(active)} alt={active.title} onError={() => setFailed(true)}/>}
        </div>
        {active.caption && <p className={styles.caption}>{active.caption}</p>}
        {live.length > 1 && <div className={styles.viewerNav}>
          <button className={styles.viewerButton} type="button" aria-label="Previous story" disabled={index === 0} onClick={() => move(-1)}>←</button>
          <button className={styles.viewerButton} type="button" aria-label="Next story" disabled={index === live.length - 1} onClick={() => move(1)}>→</button>
        </div>}
      </div>}
    </dialog>
  </section>;
}
