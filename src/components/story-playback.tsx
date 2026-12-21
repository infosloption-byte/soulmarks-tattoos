"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import { type Story } from "@/lib/stories/model";
import styles from "./studio-stories.module.css";

const photoDuration = 6000;
export const storySource = (story: Story) => "/story-media/" + story.file;

export default function StoryPlayback({ story, index, total, liked, muted, onMute, onLike, onClose, onMove, onAdvance }: {
  story: Story;
  index: number;
  total: number;
  liked: boolean;
  muted: boolean;
  onMute: (muted: boolean) => void;
  onLike: () => void;
  onClose: () => void;
  onMove: (offset: number) => void;
  onAdvance: () => void;
}) {
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(true);
  const [shareLink, setShareLink] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  const advance = useRef(onAdvance);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const isVideo = story.kind === "video";

  useEffect(() => { advance.current = onAdvance; }, [onAdvance]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function syncVisibility() { setVisible(!document.hidden); }
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);

  useEffect(() => {
    if ((!failed && isVideo) || !(ready || failed) || !playing || !visible) return;
    const duration = failed ? 3500 : photoDuration;
    let previous = performance.now();
    let frame = 0;
    function tick(time: number) {
      elapsed.current += Math.max(0, time - previous);
      previous = time;
      if (progress.current) progress.current.style.transform = `scaleX(${Math.min(1, elapsed.current / duration)})`;
      if (elapsed.current >= duration) advance.current();
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isVideo, ready, playing, visible, failed]);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (!playing || !visible) {
      player.pause();
      return;
    }
    let current = true;
    void player.play().catch(async (error: unknown) => {
      if (!current || (error instanceof DOMException && error.name === "AbortError")) return;
      if (!player.muted) {
        player.muted = true;
        onMute(true);
        try { await player.play(); return; } catch {}
      }
      if (current) setPlaying(false);
    });
    return () => { current = false; };
  }, [playing, visible, onMute]);

  function togglePlayback() {
    if (!playing && video.current) {
      // Call within the user's gesture when the browser has blocked autoplay.
      void video.current.play().catch(() => {});
    }
    setPlaying(!playing);
  }

  function endSwipe(event: TouchEvent<HTMLDivElement>) {
    const start = touch.current;
    const point = event.changedTouches[0];
    touch.current = null;
    if (!start || !point) return;
    const x = point.clientX - start.x;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(point.clientY - start.y) * 1.3) onMove(x > 0 ? -1 : 1);
  }

  async function share() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.hash = "story-" + story.id;
    const resume = playing;
    setPlaying(false);
    setAnnouncement("");
    try {
      if (navigator.share) {
        await navigator.share({ title: story.title + " · Soulmarks", url: url.href });
      } else {
        await navigator.clipboard.writeText(url.href);
        setAnnouncement("Story link copied.");
      }
      setPlaying(resume);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setPlaying(resume);
        return;
      }
      setShareLink(url.href);
    }
  }

  return <article className={styles.player} onKeyDown={event => {
    if (event.key === " " && !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement)) {
      event.preventDefault();
      togglePlayback();
    }
  }}>
    <header className={styles.playerHeader}>
      <div className={styles.timeline} aria-hidden="true">
        {Array.from({ length: total }, (_, position) => <div key={position}>
          <span ref={position === index ? progress : undefined} style={{ transform: `scaleX(${position < index ? 1 : 0})` }}/>
        </div>)}
      </div>
      <div className={styles.storyMeta}>
        <div>
          <p aria-live="polite">Studio Stories · {index + 1} of {total}</p>
          <h3 ref={title} tabIndex={-1}>{story.title}</h3>
        </div>
        <button type="button" className={styles.playerButton} aria-label="Close story" onClick={onClose}>×</button>
      </div>
    </header>
    <div className={styles.stage} onTouchStart={event => {
      const point = event.touches[0];
      touch.current = point ? { x: point.clientX, y: point.clientY } : null;
    }} onTouchEnd={endSwipe} onTouchCancel={() => { touch.current = null; }}>
      {failed ? <p role="status">This story is no longer available.</p> : isVideo
        ? <video ref={video} src={storySource(story)} muted={muted} playsInline preload="auto" aria-label={story.title}
            onError={() => { elapsed.current = 0; setFailed(true); }}
            onEnded={() => advance.current()}
            onTimeUpdate={event => {
              const player = event.currentTarget;
              if (progress.current && Number.isFinite(player.duration) && player.duration > 0) {
                progress.current.style.transform = `scaleX(${Math.min(1, player.currentTime / player.duration)})`;
              }
            }}/>
        : <img src={storySource(story)} alt={story.title} onLoad={() => setReady(true)} onError={() => setFailed(true)}/>}
    </div>
    <footer className={styles.playerFooter}>
      {story.caption && <p className={styles.caption}>{story.caption}</p>}
      <div className={styles.playerControls}>
        <div className={styles.controlGroup}>
          <button type="button" className={styles.playerButton} aria-label="Previous story" disabled={index === 0} onClick={() => onMove(-1)}>←</button>
          <button type="button" className={styles.playerButton} aria-label="Next story" disabled={index + 1 === total} onClick={() => onMove(1)}>→</button>
          <button type="button" className={styles.playerButton} aria-label={playing ? "Pause story" : "Play story"} onClick={togglePlayback}>{playing ? "Ⅱ" : "▶"}</button>
          {isVideo && !failed && <button type="button" className={`${styles.playerButton} ${styles.soundButton}`}
            aria-label={muted ? "Unmute video" : "Mute video"} onClick={() => {
              if (video.current) video.current.muted = !muted;
              onMute(!muted);
            }}>{muted ? "Sound off" : "Sound on"}</button>}
        </div>
        <div className={styles.controlGroup}>
          <button type="button" className={styles.playerButton} aria-label="Like story" aria-pressed={liked} onClick={onLike}>{liked ? "♥" : "♡"}</button>
          <button type="button" className={styles.playerButton} aria-label="Share story" onClick={() => void share()}>↗</button>
        </div>
      </div>
      {announcement && <p className={styles.feedback} role="status">{announcement}</p>}
      {shareLink && <label className={styles.shareLink}>Copy story link
        <input type="url" readOnly value={shareLink} onFocus={event => event.target.select()}/>
      </label>}
    </footer>
  </article>;
}
