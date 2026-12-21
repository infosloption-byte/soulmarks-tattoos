"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { getAdminConfig } from "@/lib/admin/config";
import { uuidPattern } from "@/lib/insights/model";
import { filePattern, uploadTypes } from "@/lib/portfolio/model";
import { storiesTag, storyBucket } from "@/lib/stories/model";

function refreshStories() {
  updateTag(storiesTag);
  revalidatePath("/");
  revalidatePath("/works");
  revalidatePath("/admin/stories");
  revalidatePath("/admin/media");
}

export async function startStoryUpload(mime: string, size: number) {
  const { client } = await requireVerifiedOwner();
  const config = getAdminConfig();
  const format = Object.hasOwn(uploadTypes, mime) ? uploadTypes[mime as keyof typeof uploadTypes] : undefined;
  if (!config || !format || !Number.isSafeInteger(size) || size <= 0 || size > format.limit) {
    return { error: "Use a supported photo up to 12 MB or a video up to 50 MB." };
  }
  const file = randomUUID() + "." + format.extension;
  const { data, error } = await client.storage.from(storyBucket).createSignedUploadUrl(file);
  return error || !data?.signedUrl
    ? { error: "Could not start the upload. Try again." }
    : { url: data.signedUrl, key: config.key, file };
}

export async function createStory(input: { title: string; caption: string; file: string; publish: boolean }) {
  const { client } = await requireVerifiedOwner();
  if (!input || typeof input.title !== "string" || typeof input.caption !== "string" ||
      typeof input.file !== "string" || typeof input.publish !== "boolean") return { error: "Invalid story details." };
  const title = input.title.trim();
  const caption = input.caption.trim();
  if (!title || title.length > 100 || caption.length > 500 || !filePattern.test(input.file)) {
    return { error: "Enter a title and upload one supported photo or video." };
  }
  const { data: file, error: storageError } = await client.storage.from(storyBucket).info(input.file);
  const mime = file?.contentType ?? "";
  const format = Object.hasOwn(uploadTypes, mime) ? uploadTypes[mime as keyof typeof uploadTypes] : undefined;
  if (storageError || !file?.size || !format || file.size > format.limit || !input.file.endsWith("." + format.extension)) {
    return { error: "The uploaded file could not be verified. Try selecting it again." };
  }
  const { error } = await client.from("soulmarks_stories").insert({
    title, caption, file: input.file, kind: format.type, published_at: input.publish ? new Date().toISOString() : null,
  });
  if (error) return { error: "Could not save the story. Refresh the list before trying again." };
  refreshStories();
  return {};
}

export async function setStoryVisibility(id: string, revision: number, publish: boolean) {
  const { client } = await requireVerifiedOwner();
  if (typeof id !== "string" || !uuidPattern.test(id) || !Number.isSafeInteger(revision) ||
      revision < 0 || typeof publish !== "boolean") return { error: "Invalid story." };
  const { data, error } = await client.from("soulmarks_stories")
    .update({ published_at: publish ? new Date().toISOString() : null, revision: revision + 1 })
    .eq("id", id).eq("revision", revision).select("id").maybeSingle();
  if (error || !data) return { error: "The story changed. Refresh before trying again." };
  refreshStories();
  return {};
}
