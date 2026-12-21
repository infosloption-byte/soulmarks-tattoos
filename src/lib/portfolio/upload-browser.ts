import { uploadTypes } from "./model";

export function fileType(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const inferred = extension === "jpeg" ? "jpg" : extension;
  if (Object.hasOwn(uploadTypes, file.type)) return file.type as keyof typeof uploadTypes;
  if (!file.type || file.type === "application/octet-stream") {
    return (Object.keys(uploadTypes) as (keyof typeof uploadTypes)[]).find(mime => uploadTypes[mime].extension === inferred);
  }
}

export async function uploadMedia(file: File, authorize: (mime: string, size: number) =>
  Promise<{ url?: string; key?: string; file?: string; error?: string }>, onProgress: (percent: number) => void) {
  const mime = fileType(file);
  if (!mime) throw new Error("Unsupported format. For video, use MP4 or WebM.");
  const { url, key, file: storedFile, error } = await authorize(mime, file.size);
  if (!url || !key || !storedFile) throw new Error(error || "Upload authorization failed.");
  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", file.type === mime ? file : file.slice(0, file.size, mime), file.name);

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("apikey", key);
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
    request.onerror = request.ontimeout = () => reject(new Error("The upload connection was interrupted. Try again."));
    request.send(body);
  });
  return storedFile;
}
