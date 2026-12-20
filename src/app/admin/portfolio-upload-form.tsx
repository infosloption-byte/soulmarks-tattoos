"use client";

import { useState, type FormEvent } from "react";
import { uploadTypes, type PortfolioItem } from "@/lib/portfolio/model";
import type { SaveResult } from "./portfolio-editor";
import { startUpload } from "./portfolio-upload";
import styles from "./admin.module.css";

type QueueItem = { id: string; file: File; stored?: string };
type Project = { slug: string; revision: number | null; draft: Record<string, unknown> };

function fileType(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const inferred = extension === "jpeg" ? "jpg" : extension;
  if (Object.hasOwn(uploadTypes, file.type)) return file.type as keyof typeof uploadTypes;
  if (!file.type || file.type === "application/octet-stream") {
    return (Object.keys(uploadTypes) as (keyof typeof uploadTypes)[]).find(mime => uploadTypes[mime].extension === inferred);
  }
}

async function directUpload(slug: string, file: File, onProgress: (percent: number) => void) {
  const mime = fileType(file);
  if (!mime) throw new Error("Unsupported format. For video, use MP4 or WebM.");
  const permit = await startUpload(slug, mime, file.size);
  if (!permit.url || !permit.key || !permit.file) throw new Error(permit.error || "Upload authorization failed.");
  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", file.type === mime ? file : file.slice(0, file.size, mime), file.name);

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", permit.url);
    request.setRequestHeader("apikey", permit.key);
    request.setRequestHeader("x-upsert", "false");
    request.timeout = 600_000;
    request.upload.onprogress = event => {
      if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100));
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else if (request.status === 413) reject(new Error("The file exceeds the storage size limit."));
      else reject(new Error("Storage rejected the file (HTTP " + request.status + ")."));
    };
    request.onerror = request.ontimeout = () => reject(new Error("The upload connection was interrupted. Try Save again."));
    request.send(body);
  });
  return permit.file;
}

export function ProjectForm({ project, types, initialTags, previews, save, onBusy, onSaved }: {
  project: Project;
  types: string[];
  initialTags: string[];
  previews: Record<string,string>;
  save: (form: FormData) => Promise<SaveResult>;
  onBusy: (value: boolean) => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(String(project.draft.name ?? ""));
  const [tags, setTags] = useState(initialTags);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [removed, setRemoved] = useState<number[]>([]);
  const [identity, setIdentity] = useState({ slug: project.slug, revision: project.revision });
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const current = (project.draft.media ?? []) as PortfolioItem[];

  function addFiles(files: FileList) {
    setError("");
    const accepted: QueueItem[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(files)) {
      const mime = fileType(file);
      if (!mime || !file.size || file.size > uploadTypes[mime].limit) {
        rejected.push(file.name + " (unsupported format or too large)");
      } else if (current.length - removed.length + queue.length + accepted.length >= 24) {
        rejected.push(file.name + " (gallery is full)");
      } else accepted.push({ id: crypto.randomUUID(), file });
    }
    setQueue(old => [...old, ...accepted]);
    if (rejected.length) setError(rejected.join("; "));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!title.trim() || !tags.length) {
      setError("Enter a title and select at least one tattoo type.");
      return;
    }
    if (current.length - removed.length + queue.length > 24) {
      setError("A project can hold up to 24 photos and videos.");
      return;
    }
    setPending(true);
    onBusy(true);
    setError("");
    const fields = new FormData();
    fields.set("name", title);
    fields.set("tags", JSON.stringify(tags));
    let currentIdentity = identity;
    let activeFile = "";
    try {
      if (currentIdentity.revision === null) {
        setProgress("Preparing project…");
        fields.set("intent", "prepare");
        fields.set("slug", currentIdentity.slug);
        const prepared = await save(fields);
        if (!prepared.slug || prepared.revision === undefined) throw new Error(prepared.error || "Could not prepare the project.");
        currentIdentity = { slug: prepared.slug, revision: prepared.revision };
        setIdentity(currentIdentity);
      }
      const uploaded: string[] = [];
      for (const entry of queue) {
        activeFile = entry.file.name;
        setProgress("Uploading " + activeFile + "…");
        const stored = entry.stored ?? await directUpload(currentIdentity.slug, entry.file,
          percent => setProgress("Uploading " + entry.file.name + " · " + percent + "%"));
        setQueue(old => old.map(item => item.id === entry.id ? { ...item, stored } : item));
        uploaded.push(stored);
      }
      activeFile = "";
      setProgress("Saving project…");
      fields.set("intent", "save");
      fields.set("slug", currentIdentity.slug);
      fields.set("revision", String(currentIdentity.revision));
      fields.set("removed", JSON.stringify(removed));
      fields.set("uploaded", JSON.stringify(uploaded));
      const result = await save(fields);
      if (result.error) throw new Error(result.error);
      onSaved();
    } catch (cause) {
      setError((activeFile ? activeFile + " · " : "") + (cause instanceof Error ? cause.message : "The project could not be saved."));
    } finally {
      setPending(false);
      setProgress("");
      onBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={styles.portfolioForm}>
      <label>Project title<input value={title} onChange={event => setTitle(event.target.value)} maxLength={160} required disabled={pending}/></label>
      <fieldset disabled={pending}>
        <legend>Tattoo types</legend>
        <div className={styles.tagOptions}>
          {Array.from(new Set([...types,...tags])).map(tag => <button type="button" key={tag} aria-pressed={tags.includes(tag)}
            onClick={() => setTags(old => old.includes(tag) ? old.filter(value => value !== tag) : [...old,tag])}>{tag}</button>)}
        </div>
      </fieldset>
      <fieldset disabled={pending}>
        <legend>Photos and videos</legend>
        {current.map((item, index) => {
          const url = item.path ? previews[item.path] : item.src;
          const marked = removed.includes(index);
          return <div key={item.src ?? index} className={styles.mediaRow}>
            {item.type === "image" && url && <img src={url} width={112} height={76} alt={item.alt || ""} style={{objectFit:"cover"}}/>}
            {item.type === "video" && url && <video src={url} controls playsInline preload="none" aria-label={item.alt || "Project video"}/>}
            <span>{item.type === "video" ? "Video" : "Photo"} {index + 1}{marked ? " · marked for removal" : ""}</span>
            <button type="button" className={styles.secondary} aria-label={(marked ? "Undo removal of " : "Remove ") + (item.type === "video" ? "video " : "photo ") + (index + 1)}
              onClick={() => setRemoved(old => marked ? old.filter(value => value !== index) : [...old,index])}>{marked ? "Undo" : "Remove"}</button>
          </div>;
        })}
        {queue.map(item => <div key={item.id} className={styles.mediaRow}>
          <span>{item.file.name}{item.stored ? " · uploaded" : ""}</span>
          <button type="button" className={styles.secondary} aria-label={"Remove " + item.file.name}
            onClick={() => setQueue(old => old.filter(value => value.id !== item.id))}>Remove</button>
        </div>)}
        <label>Add photos or videos<input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,.mp4,.webm"
          onChange={event => {
            if (event.currentTarget.files) addFiles(event.currentTarget.files);
            event.currentTarget.value = "";
          }}/></label>
        <small>JPG, PNG or WebP up to 12 MB. MP4 or WebM up to 50 MB.</small>
      </fieldset>
      {progress && <p role="status">{progress}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.primary} disabled={pending}>{pending ? "Saving…" : "Save project"}</button>
    </form>
  );
}
