"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "tus-js-client";
import { startUpload, finishUpload } from "./portfolio-upload";
import styles from "./admin.module.css";

export function MediaUploadForm({ slug, onUploaded }: { slug: string; onUploaded: () => void }) {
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
      onUploaded();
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
