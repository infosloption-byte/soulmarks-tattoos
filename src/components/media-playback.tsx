"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { type MediaItem } from "@/types/media";
import { Media } from "./media";
import styles from "./studio-stories.module.css";

const photoDuration = 6000;
const holdDelay = 250;
const swipeDistance = 48;
export type MediaDirection = "open" | "forward" | "backward";
const controlIcons = {
  close: "m6 6 12 12M18 6 6 18",
  previous: "m14 6-6 6 6 6",
  next: "m10 6 6 6-6 6",
  pause: "M9 5v14m6-14v14",
  play: "m8 5 11 7-11 7Z",
  captions: "M3 5h18v14H3zM10 10a2 2 0 1 0 0 4m7-4a2 2 0 1 0 0 4",
  unmute: "M3 9h4l5-4v14l-5-4H3Zm12 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12",
  mute: "M3 9h4l5-4v14l-5-4H3Zm13 0 5 6m0-6-5 6",
  like: "M20.8 5.8a5 5 0 0 0-7.1 0L12 7.5l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 22l8.8-9.1a5 5 0 0 0 0-7.1Z",
  share: "M12 15V3m-4 4 4-4 4 4M6 11H4v10h16V11h-2",
};

function ControlIcon({ name, filled = false }: { name: keyof typeof controlIcons; filled?: boolean }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"}
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={controlIcons[name]}/>
  </svg>;
}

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
  direction, index, total, liked, muted, onMute, onLike, onClose, onMove, onAdvance }: {
  title: string;
  item: MediaItem;
  concept?: string | null;
  shareHref: string;
  project?: boolean;
  children?: ReactNode;
  direction: MediaDirection;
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
  const [holding, setHolding] = useState(false);
  const [mediaRatio, setMediaRatio] = useState(item.width && item.height ? item.width / item.height : undefined);
  const [ready, setReady] = useState(item.type === "concept");
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(true);
  const [shareLink, setShareLink] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const mediaFrame = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  const advance = useRef(onAdvance);
  const gesture = useRef<{ pointer: number; x: number; y: number; time: number } | null>(null);
  const isVideo = item.type === "video";
  const unit = project ? "media" : "story";
  const footerCaption = project ? undefined : item.caption;
  const soundAction = muted ? "Unmute video" : "Mute video";
  const [captions, setCaptions] = useState(false);
  const running = playing && visible && !holding;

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
    if ((!failed && isVideo) || !(ready || failed) || !running) return;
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
  }, [isVideo, ready, running, failed]);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (!running) {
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
  }, [running, onMute]);

  function togglePlayback() {
    if (!playing && video.current) {
      // Call within the user's gesture when the browser has blocked autoplay.
      void video.current.play().catch(() => {});
    }
    setPlaying(!playing);
  }

  function toggleSound() {
    const player = video.current;
    if (!player) return;
    const nextMuted = !player.muted;
    player.muted = nextMuted;
    onMute(nextMuted);
  }

  function imageLoaded() {
    const image = mediaFrame.current?.querySelector("img");
    if (image?.naturalHeight) setMediaRatio(image.naturalWidth / image.naturalHeight);
    setReady(true);
  }

  function startGesture(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
    setHolding(true);
  }

  function cancelGesture(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.pointer !== event.pointerId) return;
    gesture.current = null;
    setHolding(false);
  }

  function endGesture(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.pointer !== event.pointerId) return;
    cancelGesture(event);

    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) > swipeDistance && Math.abs(x) > Math.abs(y) * 1.3) {
      if (x < 0) onAdvance();
      else onMove(-1);
      return;
    }
    if (y > swipeDistance && y > Math.abs(x) * 1.3) {
      onClose();
      return;
    }
    if (Math.hypot(x, y) > 12 || event.timeStamp - start.time >= holdDelay) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const position = (start.x - bounds.left) / bounds.width;
    if (position < 1 / 3) onMove(-1);
    else if (position > 2 / 3) onAdvance();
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
    if (event.key === " " && event.target instanceof Element && !event.target.closest("button, input, a")) {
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
        <button type="button" className={styles.playerButton} aria-label={project ? "Close project preview" : "Close story"} onClick={onClose}>
          <ControlIcon name="close"/>
        </button>
      </div>
    </header>
    <div id={project ? "previewStage" : undefined} className={styles.stage}>
      <div ref={mediaFrame} className={styles.stageFrame} data-direction={isVideo || ready || failed ? direction : undefined}
        onPointerDown={startGesture} onPointerUp={endGesture} onPointerCancel={cancelGesture}
        onLostPointerCapture={cancelGesture} onContextMenu={event => { if (gesture.current) event.preventDefault(); }}
        onDragStart={event => event.preventDefault()}>
        {failed ? <p role="status">{project ? "This media is unavailable." : "This story is no longer available."}</p> : isVideo
          ? <video ref={video} src={item.src} poster={item.poster} muted={muted} playsInline preload="auto" aria-label={item.caption || name}
              onLoadedMetadata={event => {
                const player = event.currentTarget;
                if (player.videoHeight) setMediaRatio(player.videoWidth / player.videoHeight);
              }}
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
          : <Media item={item} concept={concept} onImageLoad={imageLoaded} onImageError={() => setFailed(true)}/>}
      </div>
      <div className={styles.mediaOverlay} style={mediaRatio && !failed ? { "--media-ratio": mediaRatio } as CSSProperties : undefined}>
        <div className={styles.stageControls}>
          <div className={styles.playbackControls}>
            <button type="button" className={styles.playerButton} aria-label={(playing ? "Pause " : "Play ") + unit} onClick={togglePlayback}>
              <ControlIcon name={playing ? "pause" : "play"}/>
            </button>
            {isVideo && !failed && item.captions && <button type="button" className={styles.playerButton}
              aria-label="Closed captions" aria-pressed={captions} onClick={() => {
                const track = video.current?.textTracks[0];
                if (!track) return;
                track.mode = captions ? "disabled" : "showing";
                setCaptions(!captions);
              }}><ControlIcon name="captions"/></button>}
            {isVideo && !failed && <button type="button" className={styles.playerButton}
              aria-label={soundAction} title={soundAction} onClick={toggleSound}>
              <ControlIcon name={muted ? "unmute" : "mute"}/>
            </button>}
          </div>
          <div className={styles.socialControls}>
            <button type="button" className={styles.playerButton} aria-label={"Like " + unit} aria-pressed={liked} onClick={onLike}>
              <ControlIcon name="like" filled={liked}/>
            </button>
            <button type="button" className={styles.playerButton} aria-label={"Share " + unit} onClick={() => void share()}>
              <ControlIcon name="share"/>
            </button>
          </div>
        </div>
        {total > 1 && <div className={styles.stageNavigation}>
          <button type="button" className={styles.playerButton} id={project ? "previewPrev" : undefined}
            aria-label={"Previous " + unit} disabled={index === 0} onClick={() => onMove(-1)}>
            <ControlIcon name="previous"/>
          </button>
          <button type="button" className={styles.playerButton} id={project ? "previewNext" : undefined}
            aria-label={"Next " + unit} disabled={index + 1 === total} onClick={() => onMove(1)}>
            <ControlIcon name="next"/>
          </button>
        </div>}
      </div>
    </div>
    {(footerCaption || announcement || shareLink || children) && <footer className={styles.playerFooter}>
      {footerCaption && <p className={styles.caption}>{footerCaption}</p>}
      {announcement && <p className={styles.feedback} role="status">{announcement}</p>}
      {shareLink && <label className={styles.shareLink}>{project ? "Copy project media link" : "Copy story link"}
        <input type="url" readOnly value={shareLink} onFocus={event => event.target.select()}/>
      </label>}
      {children}
    </footer>}
  </article>;
}
