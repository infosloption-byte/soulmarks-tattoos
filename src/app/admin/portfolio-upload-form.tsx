"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "tus-js-client";
import { mediaBucket, uploadTypes, type PortfolioItem } from "@/lib/portfolio/model";
import { startUpload, finishUpload } from "./portfolio-upload";
import styles from "./admin.module.css";

type QueuedFile = {
  id: string;
  file: File;
  alt: string;
  error?: string;
  stored?: { name: string; width?: number; height?: number };
};

async function transferFile(slug: string, file: File, onProgress: (value: number) => void) {
  const permit = await startUpload(slug, file.type, file.size);
  if (!permit.token || !permit.endpoint || !permit.path || !permit.file) throw new Error(permit.error);
  const token = permit.token;
  await new Promise<void>((resolve, reject) => {
    const operation = new Upload(file, {
      endpoint: permit.endpoint,
      retryDelays: [0, 1500, 3000, 5000],
      headers: { "x-signature": token },
      uploadDataDuringCreation: true,
      storeFingerprintForResuming: false,
      chunkSize: 6 * 1024 * 1024,
      metadata: { bucketName: mediaBucket, objectName: permit.path, contentType: file.type, cacheControl: "3600" },
      onError: () => reject(new Error("Upload interrupted. Retry this file.")),
      onProgress: (sent, total) => onProgress(total ? Math.round(sent * 100 / total) : 0),
      onSuccess: () => resolve(),
    });
    operation.start();
  });
  if (file.type.startsWith("image/")) {
    try {
      const image = await createImageBitmap(file);
      const dimensions = { width: image.width, height: image.height };
      image.close();
      return { name: permit.file, ...dimensions };
    } catch {
      // Keep the original asset even when the browser cannot read its dimensions.
    }
  }
  return { name: permit.file };
}

export function MediaUploadForm({ slug, revision, remaining, disabled, onBusy, onAttached }: {
  slug: string;
  revision: number;
  remaining: number;
  disabled: boolean;
  onBusy: (value: boolean) => void;
  onAttached: (item: PortfolioItem, revision: number, file: File) => void;
}) {
  const router = useRouter();
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [active, setActive] = useState("");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [selectionError, setSelectionError] = useState("");

  function queueFiles(files: FileList) {
    setMessage("");
    const entries = Array.from(files, file => ({ id: crypto.randomUUID(), file, alt: "" }));
    const valid = entries.filter(({ file }) => {
      const format = Object.hasOwn(uploadTypes, file.type) ? uploadTypes[file.type as keyof typeof uploadTypes] : undefined;
      return format && file.size > 0 && file.size <= format.limit;
    });
    const remainingSlots = Math.max(0, remaining - queue.length);
    const accepted = valid.slice(0, remainingSlots);
    setQueue(current => [...current, ...accepted]);
    const errors = [
      entries.length > valid.length ? "Some files are unsupported or exceed the size limit (12 MB per image, 50 MB per video)." : "",
      valid.length > accepted.length ? "Some files exceed the remaining gallery slots." : "",
    ];
    setSelectionError(errors.filter(Boolean).join(" "));
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !queue.length || queue.length > remaining) return;
    onBusy(true);
    setMessage("");
    let nextRevision = revision;
    let added = 0;
    let failed = 0;
    try {
      for (const entry of queue) {
        setActive(entry.file.name);
        setProgress(0);
        let stored = entry.stored;
        try {
          stored ??= await transferFile(slug, entry.file, setProgress);
          const result = await finishUpload(slug, stored.name, entry.file.type, entry.alt, nextRevision, stored.width, stored.height);
          if (!result.item || result.revision === undefined) {
            if (result.conflict) {
              setQueue(current => current.map(item => item.id === entry.id ? { ...item, stored, error: result.error } : item));
              failed++;
              break;
            }
            throw new Error(result.error);
          }
          nextRevision = result.revision;
          onAttached(result.item, nextRevision, entry.file);
          setQueue(current => current.filter(item => item.id !== entry.id));
          added++;
        } catch (error) {
          failed++;
          setQueue(current => current.map(item => item.id === entry.id
            ? { ...item, stored, error: error instanceof Error && error.message ? error.message : "The file could not be uploaded." }
            : item));
          if (stored) break;
        }
      }
      if (added) router.refresh();
      setMessage(`${added} of ${queue.length} files added to the draft.${failed ? " Check the messages beside the remaining files." : ""}`);
    } finally {
      setActive("");
      onBusy(false);
    }
  }

  return (
    <form onSubmit={upload} className={styles.form}>
      <label htmlFor="upload-files">Images and videos</label>
      <input id="upload-files" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
        disabled={disabled || remaining <= queue.length}
        onChange={event => {
          if (event.currentTarget.files) queueFiles(event.currentTarget.files);
          event.currentTarget.value = "";
        }}/>
      <small>{remaining} slots remaining. Save any removals to free up more space.</small>
      {selectionError && <p role="alert" className={styles.error}>{selectionError}</p>}
      {queue.map(entry => (
        <fieldset key={entry.id}>
          <legend>{entry.file.name}</legend>
          <label htmlFor={entry.id}>Alt text or video description</label>
          <input id={entry.id} maxLength={250} value={entry.alt} disabled={disabled} required
            onChange={event => {
              const alt = event.target.value;
              setQueue(items => items.map(item => item.id === entry.id ? { ...item, alt } : item));
            }}/>
          {entry.error && <p role="alert" className={styles.error}>{entry.error}</p>}
          <button type="button" className={styles.secondary} disabled={disabled}
            onClick={() => setQueue(items => items.filter(item => item.id !== entry.id))}>Remove from upload queue</button>
        </fieldset>
      ))}
      {active && <label>Uploading {active}<progress value={progress} max={100}>{progress}%</progress></label>}
      {message && <p role="status">{message}</p>}
      <button type="submit" className={styles.primary} disabled={disabled || !queue.length || queue.length > remaining}>
        {active ? "Uploading…" : `Add ${queue.length || ""} ${queue.length === 1 ? "file" : "files"} to draft`.replace(/ +/g, " ")}
      </button>
    </form>
  );
}
