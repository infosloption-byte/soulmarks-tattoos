"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { uploadTypes, type PortfolioItem } from "@/lib/portfolio/model";
import type { SaveResult } from "./portfolio-editor";
import { startUpload } from "./portfolio-upload";
import styles from "./admin.module.css";

type QueueItem = { id: string; file: File; preview: string; kind: "image" | "video"; stored?: string };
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

export function ProjectForm({ project, types, initialTags, previews, save, onBusy, onClose }: {
  project: Project;
  types: string[];
  initialTags: string[];
  previews: Record<string,string>;
  save: (form: FormData) => Promise<SaveResult>;
  onBusy: (value: boolean) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(String(project.draft.name ?? ""));
  const [tags, setTags] = useState(initialTags);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [removed, setRemoved] = useState<number[]>([]);
  const [identity, setIdentity] = useState({ slug: project.slug, revision: project.revision });
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState("");
  const [transfer, setTransfer] = useState<{ id: string; percent: number } | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const previewUrls = useRef(new Set<string>());
  const uploadHelp = useId();
  const current = (project.draft.media ?? []) as PortfolioItem[];
  const editing = Boolean(project.slug);
  const mediaCount = current.length - removed.length + queue.length;
  const changed = title.trim() !== String(project.draft.name ?? "").trim() ||
    tags.length !== initialTags.length || tags.some(tag => !initialTags.includes(tag)) ||
    removed.length > 0 || queue.length > 0;

  useEffect(() => {
    const urls = previewUrls.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  function addFiles(files: FileList) {
    if (pending) return;
    setError("");
    const accepted: QueueItem[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(files)) {
      const mime = fileType(file);
      if (!mime || !file.size || file.size > uploadTypes[mime].limit) {
        rejected.push(file.name + " (unsupported format or too large)");
      } else if (current.length - removed.length + queue.length + accepted.length >= 24) {
        rejected.push(file.name + " (gallery is full)");
      } else {
        const preview = URL.createObjectURL(file.type === mime ? file : file.slice(0, file.size, mime));
        previewUrls.current.add(preview);
        accepted.push({ id: crypto.randomUUID(), file, preview, kind: uploadTypes[mime].type });
      }
    }
    setQueue(old => [...old, ...accepted]);
    if (rejected.length) setError(rejected.join("; "));
  }

  function removeFile(item: QueueItem) {
    URL.revokeObjectURL(item.preview);
    previewUrls.current.delete(item.preview);
    setQueue(old => old.filter(file => file.id !== item.id));
    setTransfer(old => old?.id === item.id ? null : old);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (editing && !changed)) return;
    const publishing = editing || (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish";
    if (!title.trim() || !tags.length) {
      setError("Enter a title and select at least one tattoo type.");
      return;
    }
    if (publishing && !mediaCount) {
      setError("Add at least one photo or video before publishing.");
      return;
    }
    if (mediaCount > 24) {
      setError("A project can hold up to 24 photos and videos.");
      return;
    }
    setPending(true);
    onBusy(true);
    setTransfer(null);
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
      for (const [index, entry] of queue.entries()) {
        if (entry.stored) {
          uploaded.push(entry.stored);
          continue;
        }
        activeFile = entry.file.name;
        setProgress(`Uploading file ${index + 1} of ${queue.length}…`);
        setTransfer({ id: entry.id, percent: 0 });
        const stored = await directUpload(currentIdentity.slug, entry.file,
          percent => setTransfer({ id: entry.id, percent }));
        setQueue(old => old.map(item => item.id === entry.id ? { ...item, stored } : item));
        setTransfer(null);
        uploaded.push(stored);
      }
      activeFile = "";
      setProgress(publishing ? "Publishing project…" : "Saving draft…");
      fields.set("intent", publishing ? "save-and-publish" : "save");
      fields.set("slug", currentIdentity.slug);
      fields.set("revision", String(currentIdentity.revision));
      fields.set("removed", JSON.stringify(removed));
      fields.set("uploaded", JSON.stringify(uploaded));
      const result = await save(fields);
      if (result.error) throw new Error(result.error);
      onClose();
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
        <div
          className={styles.uploadDropZone}
          data-dragging={dragging}
          onDragEnter={event => {
            if (!event.dataTransfer.types.includes("Files")) return;
            event.preventDefault();
            if (!pending) {
              dragDepth.current++;
              setDragging(true);
            }
          }}
          onDragOver={event => {
            if (!event.dataTransfer.types.includes("Files")) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = pending ? "none" : "copy";
          }}
          onDragLeave={() => {
            dragDepth.current = Math.max(0, dragDepth.current - 1);
            if (!dragDepth.current) setDragging(false);
          }}
          onDrop={event => {
            event.preventDefault();
            dragDepth.current = 0;
            setDragging(false);
            if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
          }}
        >
          <input ref={input} type="file" hidden aria-label="Add photos or videos" multiple
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,.mp4,.webm"
          onChange={event => {
            if (event.currentTarget.files) addFiles(event.currentTarget.files);
            event.currentTarget.value = "";
          }}/>
          <button type="button" className={styles.uploadBrowse} aria-describedby={uploadHelp} onClick={() => input.current?.click()}>
            <span className={styles.uploadGlyph} aria-hidden="true">↑</span>
            <strong>Drag and drop photos or videos</strong>
            <span className={styles.uploadBrowseLabel}>Browse files</span>
          </button>
          <small id={uploadHelp}>JPG, PNG or WebP up to 12 MB. MP4 or WebM up to 50 MB.</small>
        </div>
        {(current.length > 0 || queue.length > 0) && <ul className={styles.uploadQueue} aria-label="Project files">
          {current.map((item, index) => {
            const url = item.path ? previews[item.path] : item.src;
            const marked = removed.includes(index);
            const name = (item.type === "video" ? "Video" : item.type === "concept" ? "Design" : "Photo") + " " + (index + 1);
            return <li key={item.src ?? index} className={styles.uploadCard} data-removed={marked}>
              <div className={styles.uploadThumbnail}>
                {item.type === "image" && url && <img src={url} alt={item.alt ?? ""}/>}
                {item.type === "video" && url && <>
                  <video src={url + "#t=0.1"} poster={item.poster} preload="metadata" muted playsInline aria-hidden="true"/>
                  <span aria-hidden="true">▶</span>
                </>}
                <button type="button" className={styles.uploadRemove} aria-label={(marked ? "Undo removal of " : "Remove ") + name.toLowerCase()}
                  onClick={() => setRemoved(old => marked ? old.filter(value => value !== index) : [...old, index])}>
                  <span aria-hidden="true">{marked ? "↶" : "×"}</span>
                </button>
              </div>
              <div className={styles.uploadFileInfo}>
                <strong>{name}</strong>
                <small>{marked ? "Marked for removal" : "Existing file"}</small>
              </div>
            </li>;
          })}
          {queue.map(item => {
            const active = transfer?.id === item.id ? transfer : null;
            const status = item.stored ? "Uploaded" : active && !pending ? "Upload failed" : "Ready to upload";
            return <li key={item.id} className={styles.uploadCard}>
              <div className={styles.uploadThumbnail}>
                {item.kind === "video"
                  ? <><video src={item.preview + "#t=0.1"} preload="metadata" muted playsInline aria-hidden="true"/><span aria-hidden="true">▶</span></>
                  : <img src={item.preview} alt=""/>}
                <button type="button" className={styles.uploadRemove} aria-label={"Remove " + item.file.name}
                  onClick={() => removeFile(item)}><span aria-hidden="true">×</span></button>
              </div>
              <div className={styles.uploadFileInfo}>
                <strong title={item.file.name}>{item.file.name}</strong>
                {active && pending ? <>
                  <small>{active.percent === 100 ? "Finishing upload…" : `Uploading · ${active.percent}%`}</small>
                  <progress value={active.percent} max={100} aria-label={"Upload progress for " + item.file.name}/>
                </> : <small data-uploaded={Boolean(item.stored)}>{status}</small>}
                {item.stored && <progress value={100} max={100} aria-label={"Upload complete for " + item.file.name}/>}
              </div>
            </li>;
          })}
        </ul>}
      </fieldset>
      {progress && <p role="status">{progress}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.projectDialogActions}>
        <button type="button" className={styles.secondary} onClick={onClose} disabled={pending}>Cancel</button>
        {!editing && <button type="submit" value="draft" className={styles.secondary} disabled={pending}>Save as Draft</button>}
        {(!editing || changed) && <button type="submit" value="publish" className={styles.primary} disabled={pending}>Publish</button>}
      </div>
    </form>
  );
}
