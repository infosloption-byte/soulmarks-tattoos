"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { fileType, uploadMedia } from "@/lib/portfolio/upload-browser";
import { uploadTypes } from "@/lib/portfolio/model";
import { studioTimeZone } from "@/lib/insights/model";
import { isLiveStory, storyLifetime, type AdminStory } from "@/lib/stories/model";
import { createStory, setStoryVisibility, startStoryUpload } from "./story-actions";
import styles from "./admin.module.css";

const date = new Intl.DateTimeFormat("en-NZ", { dateStyle: "medium", timeStyle: "short", timeZone: studioTimeZone });
const empty = { title: "", caption: "" };

export default function StoriesManager({ rows, previews, now }: {
  rows: AdminStory[];
  previews: Record<string, string>;
  now: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [details, setDetails] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [uploaded, setUploaded] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rowError, setRowError] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);
  const mime = file && fileType(file);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function reset() {
    setDetails(empty);
    setFile(null);
    setPreview("");
    setUploaded("");
    setProgress(null);
    setError("");
  }

  function select(next: File | null) {
    setFile(null);
    setPreview("");
    setUploaded("");
    setProgress(null);
    setError("");
    if (!next) return;
    const format = fileType(next);
    if (!format || !next.size || next.size > uploadTypes[format].limit) {
      setError("Choose a JPG, PNG or WebP photo up to 12 MB, or an MP4 or WebM video up to 50 MB.");
      return;
    }
    setFile(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const publish = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish";
    if (!file || !details.title.trim()) {
      setError("Enter a title and choose a photo or video.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      let stored = uploaded;
      if (!stored) {
        setProgress(0);
        stored = await uploadMedia(file, startStoryUpload, setProgress);
        setUploaded(stored);
      }
      const result = await createStory({ ...details, file: stored, publish });
      if (result.error) setError(result.error);
      else dialog.current?.close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the story.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function change(row: AdminStory, publish: boolean) {
    setUpdating(row.id);
    setRowError("");
    try {
      const result = await setStoryVisibility(row.id, row.revision, publish);
      if (result.error) setRowError(result.error);
    } catch {
      setRowError("Could not update the story. Try again.");
    } finally {
      setUpdating(null);
    }
  }

  return <>
    <div className={styles.dashboardHeading}>
      <div><small>Workspace / Stories</small><h1>Studio Stories</h1></div>
      <button type="button" className={styles.secondary} onClick={() => dialog.current?.showModal()}>+ New Story</button>
    </div>
    <div className={styles.portfolioTable}>
      {rowError && <p role="alert">{rowError}</p>}
      {rows.length ? <div className={styles.tableScroll}><table>
        <thead><tr>{["Story", "Media", "Status", "Expires (Auckland)", "Actions"].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => {
          const live = isLiveStory(row, now);
          const src = previews[row.file];
          return <tr key={row.id}>
            <td><strong>{row.title}</strong>{row.caption && <small>{row.caption}</small>}</td>
            <td>{src ? <a href={src} target="_blank" rel="noopener noreferrer">{row.kind === "video" ? "Open video" : "Open photo"}</a> : row.kind}</td>
            <td>{live ? "Live" : row.published_at ? "Expired" : "Unpublished"}</td>
            <td>{row.published_at ? date.format(new Date(Date.parse(row.published_at) + storyLifetime)) : "—"}</td>
            <td><button type="button" className={styles.secondary} disabled={updating !== null} onClick={() => void change(row, !live)}>
              {updating === row.id ? "Saving…" : live ? "Unpublish" : "Publish"}
            </button></td>
          </tr>;
        })}</tbody>
      </table></div> : <p>No stories yet.</p>}
    </div>
    <dialog ref={dialog} className={styles.projectDialog} aria-labelledby="new-story-title"
      onClose={reset} onCancel={event => { if (busy) event.preventDefault(); }}>
      <div className={styles.portfolioTools}>
        <h2 id="new-story-title">New story</h2>
        <button type="button" className={styles.secondary} disabled={busy} aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <form className={styles.portfolioForm} onSubmit={submit}>
        <label>Title<input required maxLength={100} value={details.title} disabled={busy} onChange={e => setDetails({ ...details, title: e.target.value })}/></label>
        <label>Caption (optional)<textarea rows={3} maxLength={500} value={details.caption} disabled={busy} onChange={e => setDetails({ ...details, caption: e.target.value })}/></label>
        <label>Photo or video<input type="file" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm" disabled={busy} onChange={event => {
          select(event.currentTarget.files?.[0] ?? null);
          event.currentTarget.value = "";
        }}/></label>
        {file && <div className={styles.storyPreview}>
          {preview && mime && (uploadTypes[mime].type === "video"
            ? <video controls playsInline src={preview} aria-label="Video preview"/>
            : <img src={preview} alt="Selected story photo"/>)}
          <span>{file.name}</span>
          <button type="button" className={styles.secondary} disabled={busy} onClick={() => select(null)}>Remove file</button>
        </div>}
        {progress !== null && <div>
          <progress value={progress} max={100} aria-label="Story upload progress"/> <span>{progress}%</span>
        </div>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.projectDialogActions}>
          <button type="button" className={styles.secondary} disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" className={styles.secondary} value="draft" disabled={busy}>Save draft</button>
          <button type="submit" className={styles.primary} value="publish" disabled={busy}>{busy ? "Saving…" : "Publish"}</button>
        </div>
      </form>
    </dialog>
  </>;
}
