"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "tus-js-client";
import { categories, type PortfolioRecord } from "@/lib/portfolio/model";
import { createProject, finishUpload, saveProject, startUpload } from "./actions";
import styles from "../admin.module.css";

export function NewProjectForm() {
  const [state, action, pending] = useActionState(createProject, {});
  return (
    <form action={action} className={styles.form}>
      <label htmlFor="project-title">Project title</label>
      <input id="project-title" name="title" maxLength={90} required />
      <label htmlFor="project-slug">URL slug</label>
      <input id="project-slug" name="slug" placeholder="example-project" maxLength={64} pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
      <label htmlFor="project-category">Style</label>
      <select id="project-category" name="category">
        {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <label htmlFor="project-kind">Classification</label>
      <select id="project-kind" name="kind">
        <option value="studio">Studio work</option>
        <option value="concept">Design concept</option>
      </select>
      {state.error && <p className={styles.error} role="alert">{state.error}</p>}
      <button className={styles.primary} disabled={pending}>{pending ? "Creating…" : "Create draft"}</button>
    </form>
  );
}

export function EditProjectForm({ record, previews, hasOriginal }: { record: PortfolioRecord; previews: Record<string, string>; hasOriginal: boolean }) {
  const { draft, slug } = record;
  const actionForProject = saveProject.bind(null, slug);
  const [state, action, pending] = useActionState(actionForProject, {});
  const published = !!record.live && !("archived" in record.live);
  return (
    <form action={action} className={styles.form}>
      <input type="hidden" name="revision" value={record.revision} />
      <label htmlFor="edit-title">Project title</label>
      <input id="edit-title" name="title" maxLength={90} defaultValue={draft.title} required />
      <label htmlFor="edit-description">Description</label>
      <textarea id="edit-description" name="description" rows={5} maxLength={4000} defaultValue={draft.description} />
      <label htmlFor="edit-category">Style</label>
      <select id="edit-category" name="category" defaultValue={draft.category}>
        {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <label htmlFor="edit-kind">Classification</label>
      <select id="edit-kind" name="kind" defaultValue={draft.real ? "studio" : "concept"}>
        <option value="studio">Studio work</option>
        <option value="concept">Design concept</option>
      </select>
      <label htmlFor="edit-order">Display order</label>
      <input id="edit-order" name="order" type="number" min={0} max={999} defaultValue={draft.order} required />
      {draft.media.length > 0 && (
        <fieldset className={styles.mediaFieldset}>
          <legend>Gallery</legend>
          {draft.media.map((item, index) => {
            const preview = item.path ? previews[item.path] : item.src;
            return (
              <fieldset className={styles.mediaEditor} key={item.src ?? index}>
                <legend>{item.type === "video" ? "Video" : "Image"} {index + 1}</legend>
                {item.type !== "video" && preview && (
                  <img src={preview} alt={item.alt || ""} width={124} height={94} loading="lazy" className={styles.thumbnail} />
                )}
                {item.type === "video" && preview && <a href={preview} target="_blank" rel="noopener noreferrer">Play preview ↗</a>}
                <label htmlFor={"alt-" + index}>Alt text or video description</label>
                <input id={"alt-" + index} name={"alt-" + index} maxLength={250} defaultValue={item.alt} />
                <label htmlFor={"caption-" + index}>Caption</label>
                <input id={"caption-" + index} name={"caption-" + index} maxLength={250} defaultValue={item.caption} />
                <label htmlFor={"position-" + index}>Gallery order</label>
                <input id={"position-" + index} name={"position-" + index} type="number" min={1} max={24} defaultValue={index + 1} required />
                {item.type !== "video" && <label className={styles.inlineControl}><input name="cover" type="radio" value={index} defaultChecked={index === draft.coverIndex} /> Use as cover</label>}
                <label className={styles.inlineControl}><input name={"remove-" + index} type="checkbox" /> Remove from draft</label>
              </fieldset>
            );
          })}
        </fieldset>
      )}
      {state.error && <p className={styles.error} role="alert">{state.error}</p>}
      <div className={styles.actions}>
        <button className={styles.secondary} name="intent" value="save" disabled={pending}>Save draft</button>
        <button className={styles.primary} name="intent" value="publish" disabled={pending}>Publish</button>
        {(published || (!record.live && hasOriginal)) && (
          <button className={styles.secondary} name="intent" value="archive" formNoValidate disabled={pending}
            onClick={event => { if (!window.confirm("Archive this project and remove it from the public portfolio?")) event.preventDefault(); }}
          >Archive project</button>
        )}
      </div>
    </form>
  );
}

export function MediaUploadForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    const alt = data.get("upload-alt");
    if (!(file instanceof File) || typeof alt !== "string") return;
    setPending(true);
    setFailed(false);
    setMessage("");
    setProgress(0);
    try {
      const permit = await startUpload(slug, file.type, file.size);
      if (!permit.token || !permit.endpoint || !permit.path || !permit.file) {
        throw new Error(permit.error);
      }
      const token = permit.token;
      await new Promise<void>((resolve, reject) => {
        const operation = new Upload(file, {
          endpoint: permit.endpoint,
          retryDelays: [0, 1500, 3000, 5000],
          headers: { "x-signature": token },
          uploadDataDuringCreation: true,
          storeFingerprintForResuming: false,
          chunkSize: 6 * 1024 * 1024,
          metadata: { bucketName: "soulmarks-portfolio", objectName: permit.path, contentType: file.type, cacheControl: "3600" },
          onError: () => reject(new Error("The upload was interrupted. Try again.")),
          onProgress: (sent, total) => setProgress(total ? Math.round(sent * 100 / total) : 0),
          onSuccess: () => resolve(),
        });
        operation.start();
      });
      let width: number | undefined;
      let height: number | undefined;
      if (file.type.startsWith("image/")) {
        try {
          const image = await createImageBitmap(file);
          width = image.width;
          height = image.height;
          image.close();
        } catch {
          // Photos without browser-readable dimensions still retain their original file.
        }
      }
      const result = await finishUpload(slug, permit.file, file.type, alt, width, height);
      if (result.error) throw new Error(result.error);
      form.reset();
      setMessage(result.success || "Media added to the draft.");
      router.refresh();
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error && error.message ? error.message : "The media could not be uploaded.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={upload} className={styles.form}>
      <label htmlFor="upload-file">Image or video</label>
      <input id="upload-file" name="file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required />
      <label htmlFor="upload-alt">Alt text or video description</label>
      <input id="upload-alt" name="upload-alt" maxLength={250} required />
      {pending && <progress aria-label="Upload progress" value={progress} max={100}>{progress}%</progress>}
      {message && <p role={failed ? "alert" : "status"} className={failed ? styles.error : undefined}>{message}</p>}
      <button type="submit" className={styles.primary} disabled={pending}>{pending ? "Uploading…" : "Add to draft"}</button>
    </form>
  );
}
