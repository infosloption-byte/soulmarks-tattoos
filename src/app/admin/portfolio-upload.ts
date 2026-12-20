"use server";

import { randomUUID } from "node:crypto";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { getAdminConfig } from "@/lib/admin/config";
import { isSlug, mediaBucket, uploadTypes } from "@/lib/portfolio/model";

export async function startUpload(slug: string, mime: string, size: number) {
  const { client } = await requireVerifiedOwner();
  const config = getAdminConfig();
  const format = Object.hasOwn(uploadTypes, mime) ? uploadTypes[mime as keyof typeof uploadTypes] : null;
  if (!config || !format || !isSlug(slug) || !Number.isInteger(size) || size <= 0 || size > format.limit) {
    return { error: "Use JPG, PNG or WebP up to 12 MB, or MP4 or WebM up to 50 MB." };
  }

  const { data: project, error: projectError } = await client.from("soulmarks_portfolio").select("slug").eq("slug", slug).maybeSingle();
  if (projectError || !project) return { error: "This project is unavailable. Reopen it and try again." };
  const file = randomUUID() + "." + format.extension;
  const { data, error } = await client.storage.from(mediaBucket).createSignedUploadUrl(slug + "/" + file);
  if (error || !data?.signedUrl) return { error: "The upload could not be authorized." };
  return { url: data.signedUrl, key: config.key, file };
}
