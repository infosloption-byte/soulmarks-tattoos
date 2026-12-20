"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { getAdminConfig } from "@/lib/admin/config";
import {
   isSlug, mediaBucket, mediaPath, uploadTypes,
  type PortfolioItem, type PortfolioRecord,
} from "@/lib/portfolio/model";

type Client = Awaited<ReturnType<typeof requireVerifiedOwner>>["client"];
async function getRecord(client: Client, slug: string) {
  const { data, error } = await client.from("soulmarks_portfolio").select("*").eq("slug", slug).maybeSingle();
  return { record: data as PortfolioRecord | null, failed: Boolean(error) };
}

export async function startUpload(slug: string, mime: string, size: number) {
  const { client } = await requireVerifiedOwner();
  const format = Object.hasOwn(uploadTypes, mime) ? uploadTypes[mime as keyof typeof uploadTypes] : null;
  const config = getAdminConfig();
  if (!config || !format || !isSlug(slug) || !Number.isInteger(size) || size <= 0 || size > format.limit) {
    return { error: "Upload a JPG, PNG or WebP up to 12 MB, or an MP4 or WebM up to 50 MB." };
  }
  const { record } = await getRecord(client, slug);
  if (!record || (record.draft.media?.length ?? 0) >= 24) return { error: "This project is unavailable or already has 24 media items." };

  const file = randomUUID() + "." + format.extension;
  const path = slug + "/" + file;
  const { data, error } = await client.storage.from(mediaBucket).createSignedUploadUrl(path);
  if (error || !data?.token) return { error: "The upload could not be authorized." };

  const endpoint = new URL("/storage/v1/upload/resumable", config.url);
  if (/^[a-z0-9]+\.supabase\.co$/.test(endpoint.hostname)) {
    endpoint.hostname = endpoint.hostname.replace(".supabase.co", ".storage.supabase.co");
  }
  return { endpoint: endpoint.href, token: data.token, path, file };
}

export async function finishUpload(slug: string, file: string, mime: string, alt: string, expectedRevision: number, width?: number, height?: number) {
  const { client } = await requireVerifiedOwner();
  const path = mediaPath(slug, file);
  const format = Object.hasOwn(uploadTypes, mime) ? uploadTypes[mime as keyof typeof uploadTypes] : null;
  if (!path || !format || !file.endsWith("." + format.extension) || typeof alt !== "string" || alt.trim().length > 250) {
    return { error: "The uploaded file could not be identified." };
  }
  const { data: fileInfo, error: fileError } = await client.storage.from(mediaBucket).info(path);
  if (fileError || !fileInfo || !fileInfo.size || fileInfo.size > format.limit || fileInfo.contentType !== mime) {
    return { error: "The upload is incomplete or does not match the expected file type." };
  }
  const { record } = await getRecord(client, slug);
  if (!record) return { error: "This project is unavailable." };
  const media = record.draft.media ?? [];
  const existing = media.find(item => item.path === path);
  if (!Number.isInteger(expectedRevision) || record.revision !== expectedRevision + Number(Boolean(existing))) {
    return { error: "This draft changed in another session. Reopen it before continuing.", conflict: true };
  }
  if (existing) return { item: existing, revision: record.revision };
  if (media.length >= 24) return { error: "This project already has 24 media items." };

  const validDimension = (value?: number) => Number.isInteger(value) && value! > 0 && value! <= 16000 ? value : undefined;
  const item: PortfolioItem = {
    path, src: "/portfolio-media/" + path, downloadHref: "/portfolio-media/" + path + "?download=1", type: format.type, alt: alt.trim(),
    width: validDimension(width), height: validDimension(height), download: true,
  };
  const { data, error } = await client.from("soulmarks_portfolio").update({
    draft: { ...record.draft, media: [...media, item] },
    revision: record.revision + 1,
  }).eq("slug", slug).eq("revision", record.revision).select("slug").maybeSingle();
  if (error || !data) return { error: "The file reached storage but could not be attached. Retry this file." };

  revalidatePath("/admin/portfolio");
  return { item, revision: record.revision + 1 };
}
