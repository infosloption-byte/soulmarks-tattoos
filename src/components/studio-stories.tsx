"use client";

import { useEffect, useRef, useState } from "react";
import { isLiveStory, storyLifetime, type Story } from "@/lib/stories/model";
import StoryPlayback, { storySource } from "./story-playback";
import styles from "./studio-stories.module.css";

const sharedStory = /^#story-([0-9a-f-]{36})$/i;
const likeKey = "soulmarks-story-likes";

export function StudioStories({ stories, initialTime }: { stories: Story[]; initialTime: number }) {
  const [now, setNow] = useState(initialTime);
  const [selected, setSelected] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const [likes, setLikes] = useState<string[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const strip = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const live = stories.filter(story => isLiveStory(story, now));
  const index = live.findIndex(story => story.id === selected);
  const active = live[index];
  const viewerOpen = Boolean(active);
  const nextExpiration = live.reduce((earliest, story) =>
    Math.min(earliest, Date.parse(story.published_at ?? "") + storyLifetime), Infinity);

  useEffect(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(likeKey) ?? "[]");
      if (Array.isArray(value)) setLikes(value.filter((id): id is string => typeof id === "string").slice(-100));
    } catch {}
  }, []);

  useEffect(() => {
    function openShared() {
      const time = Date.now();
      setNow(time);
      const match = location.hash.match(sharedStory);
      if (!match) return;
      const story = stories.find(item => item.id === match[1] && isLiveStory(item, time));
      if (story) {
        setUnavailable(false);
        setSelected(story.id);
      } else {
        setUnavailable(true);
        document.getElementById("stories")?.scrollIntoView();
      }
    }
    openShared();
    window.addEventListener("hashchange", openShared);
    return () => window.removeEventListener("hashchange", openShared);
  }, [stories]);

  useEffect(() => {
    if (!Number.isFinite(nextExpiration)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, nextExpiration - Date.now() + 50));
    return () => window.clearTimeout(timer);
  }, [nextExpiration]);

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (!viewerOpen) {
      if (modal.open) modal.close();
      return;
    }
    if (!modal.open) modal.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = old; };
  }, [viewerOpen]);

  function close() {
    dialog.current?.close();
  }

  function onClosed() {
    setSelected(null);
    if (sharedStory.test(location.hash)) {
      history.replaceState(history.state, "", location.pathname + location.search + "#stories");
    }
  }

  function open(story: Story) {
    setUnavailable(false);
    setMuted(true);
    setSelected(story.id);
  }

  function move(offset: number) {
    const next = live[index + offset];
    if (next) setSelected(next.id);
  }

  function like(id: string) {
    const next = likes.includes(id) ? likes.filter(liked => liked !== id) : [...likes, id].slice(-100);
    setLikes(next);
    try { localStorage.setItem(likeKey, JSON.stringify(next)); } catch {}
  }

  function scroll(direction: number) {
    const row = strip.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.75, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  const upcoming = live.slice(index + 1, index + 4);
  return <section className={`wrap section ${styles.section}`} id="stories" aria-labelledby="stories-title">
    <div className={`secthead ${styles.header}`}>
      <div><div className="eyebrow">02 / Studio updates</div><h2 className="inline-title" id="stories-title">Studio <em>stories.</em></h2></div>
      <p>See what’s happening at Soulmarks, from fresh ink to moments behind the scenes.</p>
    </div>
    {unavailable && <p className={styles.empty} role="status">This shared story is no longer live.</p>}
    {live.length ? <div className={styles.rail}>
      <ul ref={strip} className={styles.strip}>
        {live.map(story => <li key={story.id}>
          <button type="button" className={styles.card} aria-haspopup="dialog" aria-label={"Open story: " + story.title} onClick={() => open(story)}>
            <span className={styles.cover}>
              {story.kind === "video" ? <><video src={storySource(story) + "#t=0.1"} preload="metadata" muted playsInline aria-hidden="true"/>
                <span className={styles.play} aria-hidden="true">▶</span></> :
                <img src={storySource(story)} alt="" loading="lazy" decoding="async"/>}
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
    <dialog ref={dialog} className={styles.dialog} aria-label="Studio story" onClose={onClosed}
      onKeyDown={event => {
        if (event.target instanceof HTMLInputElement) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      {active && <>
        <div className={styles.wordmark} aria-hidden="true">SOULMARKS <span>TATTOO STUDIO</span></div>
        <StoryPlayback key={active.id} story={active} index={index} total={live.length} liked={likes.includes(active.id)}
          muted={muted} onMute={setMuted} onLike={() => like(active.id)} onClose={close} onMove={move}
          onAdvance={() => index + 1 < live.length ? move(1) : close()}/>
        {upcoming.length > 0 && <aside className={styles.upcoming} aria-label="Upcoming stories">
          <h3>Up next</h3>
          {upcoming.map(story => <button key={story.id} type="button" onClick={() => setSelected(story.id)}>
            {story.kind === "image" ? <img src={storySource(story)} alt="" loading="lazy"/> :
              <span aria-hidden="true">▶</span>}
            <strong>{story.title}</strong>
          </button>)}
        </aside>}
      </>}
    </dialog>
  </section>;
}
