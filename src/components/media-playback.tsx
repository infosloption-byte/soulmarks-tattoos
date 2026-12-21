"use client";

import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { type MediaItem } from "@/types/media";
import { Media } from "./media";
import styles from "./studio-stories.module.css";

const photoDuration = 6000;
export function useMediaLikes(key: string) {
  const [likes, setLikes] = useState<string[]>([]);
  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      if (Array.isArray(stored)) setLikes(stored.filter((id): id is string => typeof id === "string").slice(-100));
    } catch {}
  }, [key]);
  function toggle(id: string) {
    const next = likes.includes(id) ? likes.filter(liked => liked !== id) : [...likes, id].slice(-100);
    setLikes(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  }
  return { likes, toggle };
}

export default function MediaPlayback({ title: name, item, concept = null, shareHref, project = false, children,
  index, total, liked, muted, onMute, onLike, onClose, onMove, onAdvance }: {
  title: string;
  item: MediaItem;
  concept?: string | null;
  shareHref: string;
  project?: boolean;
  children?: ReactNode;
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
  const [ready, setReady] = useState(item.type === "concept");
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
  const isVideo = item.type === "video";
  const unit = project ? "media" : "story";
  const [captions, setCaptions] = useState(false);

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
    const url = new URL(shareHref.startsWith("#") ? window.location.pathname + shareHref : shareHref, window.location.origin);
    const resume = playing;
    setPlaying(false);
    setAnnouncement("");
    try {
      if (navigator.share) {
        await navigator.share({ title: name + " · Soulmarks", url: url.href });
      } else {
        await navigator.clipboard.writeText(url.href);
        setAnnouncement(project ? "Project media link copied." : "Story link copied.");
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
          <p id={project ? "previewCount" : undefined} aria-live="polite">{project ? `${index + 1} / ${total}` : `Studio Stories · ${index + 1} of ${total}`}</p>
          <h3 id={project ? "detailTitle" : undefined} ref={title} tabIndex={-1}>{name}</h3>
        </div>
        <button type="button" className={styles.playerButton} aria-label={project ? "Close project preview" : "Close story"} onClick={onClose}>×</button>
      </div>
    </header>
    <div id={project ? "previewStage" : undefined} className={styles.stage} onTouchStart={event => {
      const point = event.touches[0];
      touch.current = point ? { x: point.clientX, y: point.clientY } : null;
    }} onTouchEnd={endSwipe} onTouchCancel={() => { touch.current = null; }}>
      {failed ? <p role="status">{project ? "This media is unavailable." : "This story is no longer available."}</p> : isVideo
        ? <video ref={video} src={item.src} poster={item.poster} muted={muted} playsInline preload="auto" aria-label={item.caption || name}
            onError={() => { elapsed.current = 0; setFailed(true); }}
            onEnded={() => advance.current()}
            onTimeUpdate={event => {
              const player = event.currentTarget;
              if (progress.current && Number.isFinite(player.duration) && player.duration > 0) {
                progress.current.style.transform = `scaleX(${Math.min(1, player.currentTime / player.duration)})`;
              }
            }}>
            {item.captions && <track kind="captions" srcLang="en" label="English" src={item.captions}/>}
          </video>
        : <Media item={item} concept={concept} onImageLoad={() => setReady(true)} onImageError={() => setFailed(true)}/>}
    </div>
    <footer className={styles.playerFooter}>
      {item.caption && <p className={styles.caption}>{item.caption}</p>}
      <div className={styles.playerControls}>
        <div className={styles.controlGroup}>
          <button type="button" className={styles.playerButton} id={project ? "previewPrev" : undefined} aria-label={"Previous " + unit} disabled={index === 0} onClick={() => onMove(-1)}>←</button>
          <button type="button" className={styles.playerButton} id={project ? "previewNext" : undefined} aria-label={"Next " + unit} disabled={index + 1 === total} onClick={() => onMove(1)}>→</button>
          <button type="button" className={styles.playerButton} aria-label={(playing ? "Pause " : "Play ") + unit} onClick={togglePlayback}>{playing ? "Ⅱ" : "▶"}</button>
          {isVideo && !failed && item.captions && <button type="button" className={styles.playerButton}
            aria-label="Closed captions" aria-pressed={captions} onClick={() => {
              const track = video.current?.textTracks[0];
              if (!track) return;
              track.mode = captions ? "disabled" : "showing";
              setCaptions(!captions);
            }}>CC</button>}
          {isVideo && !failed && <button type="button" className={`${styles.playerButton} ${styles.soundButton}`}
            aria-label={muted ? "Unmute video" : "Mute video"} onClick={() => {
              if (video.current) video.current.muted = !muted;
              onMute(!muted);
            }}>{muted ? "Sound off" : "Sound on"}</button>}
        </div>
        <div className={styles.controlGroup}>
          <button type="button" className={styles.playerButton} aria-label={"Like " + unit} aria-pressed={liked} onClick={onLike}>{liked ? "♥" : "♡"}</button>
          <button type="button" className={styles.playerButton} aria-label={"Share " + unit} onClick={() => void share()}>↗</button>
        </div>
      </div>
      {announcement && <p className={styles.feedback} role="status">{announcement}</p>}
      {shareLink && <label className={styles.shareLink}>{project ? "Copy project media link" : "Copy story link"}
        <input type="url" readOnly value={shareLink} onFocus={event => event.target.select()}/>
      </label>}
      {children}
    </footer>
  </article>;
}
