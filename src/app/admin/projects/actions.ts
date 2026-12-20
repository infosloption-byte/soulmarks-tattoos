"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { getAdminConfig } from "@/lib/admin/config";
import { originalProjects } from "@/lib/portfolio/public";
import {
  isCategory, isSlug, mediaBucket, mediaPath, portfolioTag, uploadTypes,
  type PortfolioContent, type PortfolioItem, type PortfolioRecord,
} from "@/lib/portfolio/model";

export type ProjectAction = { error?: string; success?: string; revision?: number };

function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

type Client = Awaited<ReturnType<typeof requireVerifiedOwner>>["client"];
async function getRecord(client: Client, slug: string) {
  const { data, error } = await client.from("soulmarks_portfolio").select("*").eq("slug", slug).maybeSingle();
  return { record: data as PortfolioRecord | null, failed: Boolean(error) };
}

function touchPublicPortfolio() {
  updateTag(portfolioTag);
  for (const path of ["/", "/works", "/works/[slug]", "/sitemap.xml", "/portfolio.json", "/llms.txt", "/llms-full.txt", "/ai/[document]"]) {
    if (path.includes("[")) revalidatePath(path, "page");
    else revalidatePath(path);
  }
}

export async function createProject(_previous: ProjectAction, form: FormData): Promise<ProjectAction> {
  const { client } = await requireVerifiedOwner();
  const title = field(form, "title");
  const slug = field(form, "slug").toLowerCase();
  const category = field(form, "category");
  if (!title || title.length > 90 || !isSlug(slug) || !isCategory(category)) {
    return { error: "Enter a title, a unique URL slug and a style." };
  }
  if (originalProjects.some(project => project.slug === slug)) return { error: "This URL belongs to an existing project." };

  const draft: PortfolioContent = {
    title, category, description: "", real: field(form, "kind") === "studio",
    concept: null, media: [], coverIndex: 0, order: 100,
  };
  const { error } = await client.from("soulmarks_portfolio").insert({ slug, draft });
  if (error) return { error: error.code === "23505" ? "That project URL is already in use." : "The draft could not be created." };
  redirect("/admin/projects/" + slug + "/");
}

export async function editOriginal(form: FormData) {
  const { client } = await requireVerifiedOwner();
  const slug = field(form, "slug");
  const original = originalProjects.find(project => project.slug === slug);
  if (!original) redirect("/admin/projects/");

  const draft: PortfolioContent = {
    title: original.title, description: original.description, category: original.category,
    real: original.real, media: original.media, concept: original.concept,
    coverIndex: original.coverIndex, order: original.position,
  };
  const { error } = await client.from("soulmarks_portfolio").insert({ slug, draft, position: original.position });
  if (error && error.code !== "23505") redirect("/admin/projects/?status=unavailable");
  redirect("/admin/projects/" + slug + "/");
}

export async function saveProject(slug: string, previous: ProjectAction, form: FormData): Promise<ProjectAction> {
  const { client } = await requireVerifiedOwner();
  if (!isSlug(slug)) return { error: "That project URL is invalid." };

  const { record, failed } = await getRecord(client, slug);
  if (failed || !record) return { error: "This project could not be loaded." };

  const revision = previous.revision ?? Number(field(form, "revision"));
  if (record.revision !== revision) return { error: "This project changed. Refresh the page before saving." };
  const intent = field(form, "intent");
  if (intent === "archive") {
    const { data, error } = await client.from("soulmarks_portfolio")
      .update({ live: { archived: true }, revision: revision + 1 }).eq("slug", slug).eq("revision", revision).select("slug").maybeSingle();
    if (error || !data) return { error: "The project could not be archived. Refresh and try again." };
    touchPublicPortfolio();
    redirect("/admin/projects/?status=archived");
  }

  const title = field(form, "title");
  const category = field(form, "category");
  const description = field(form, "description");
  const order = Number(field(form, "order"));
  if (!title || title.length > 90 || !isCategory(category) || description.length > 4000 ||
    !Number.isInteger(order) || order < 0 || order > 999) {
    return { error: "Check the title, style, description and display order." };
  }
  const selectedCover = Number(field(form, "cover"));
  const entries = record.draft.media.map((item, index) => ({
    item: { ...item, alt: field(form, "alt-" + index), caption: field(form, "caption-" + index) },
    index,
    order: Number(field(form, "position-" + index)),
    remove: form.has("remove-" + index),
  })).filter(entry => !entry.remove).sort((a, b) => a.order - b.order || a.index - b.index);
  const media = entries.map(entry => entry.item);
  if (media.some(item => (item.alt?.length ?? 0) > 250 || (item.caption?.length ?? 0) > 250)) {
    return { error: "Media descriptions and captions must be 250 characters or fewer." };
  }
  const coverIndex = Math.max(0, entries.findIndex(entry => entry.index === selectedCover));
  const draft: PortfolioContent = {
    title, category, description, order, media, coverIndex,
    real: field(form, "kind") === "studio", concept: record.draft.concept,
  };
  if (intent === "publish" && (!description || !media.length ||
    media[coverIndex]?.type === "video" || media.some(item => item.type === "image" && !item.alt))) {
    return { error: "Add a description, choose an image as the cover, and add alt text to every photo before publishing." };
  }
  if (intent !== "save" && intent !== "publish") return { error: "Choose Save draft or Publish." };

  const updates = intent === "publish"
    ? { draft, live: draft, position: order, revision: revision + 1 }
    : { draft, revision: revision + 1 };
  const { data, error } = await client.from("soulmarks_portfolio").update(updates)
    .eq("slug", slug).eq("revision", revision).select("slug").maybeSingle();
  if (error || !data) return { error: "The project changed or could not be saved. Refresh and try again." };

  if (intent === "publish") touchPublicPortfolio();
  revalidatePath("/admin/projects/" + slug);
  // Reload the editor so reordered rows and their input indexes stay aligned.
  redirect("/admin/projects/" + slug + "/?status=" + (intent === "publish" ? "published" : "saved"));
}

export async function startUpload(slug: string, mime: string, size: number) {
  const { client } = await requireVerifiedOwner();
  const format = Object.hasOwn(uploadTypes, mime) ? uploadTypes[mime as keyof typeof uploadTypes] : null;
  const config = getAdminConfig();
  if (!config || !format || !isSlug(slug) || !Number.isInteger(size) || size <= 0 || size > format.limit) {
    return { error: "Upload a JPG, PNG or WebP up to 12 MB, or an MP4 or WebM up to 50 MB." };
  }
  const { record } = await getRecord(client, slug);
  if (!record || record.draft.media.length >= 24) return { error: "This project is unavailable or already has 24 media items." };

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

export async function finishUpload(slug: string, file: string, mime: string, alt: string, width?: number, height?: number) {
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
  if (!record || record.draft.media.length >= 24) return { error: "This project is unavailable or already has 24 media items." };
  if (record.draft.media.some(item => item.path === path)) return { success: "Media already added." };

  const validDimension = (value?: number) => Number.isInteger(value) && value! > 0 && value! <= 16000 ? value : undefined;
  const item: PortfolioItem = {
    path, src: "/portfolio-media/" + path, downloadHref: "/portfolio-media/" + path + "?download=1", type: format.type, alt: alt.trim(),
    width: validDimension(width), height: validDimension(height), download: true,
  };
  const { data, error } = await client.from("soulmarks_portfolio").update({
    draft: { ...record.draft, media: [...record.draft.media, item] },
    revision: record.revision + 1,
  }).eq("slug", slug).eq("revision", record.revision).select("slug").maybeSingle();
  if (error || !data) return { error: "The draft changed while uploading. Retry attaching the uploaded file." };

  revalidatePath("/admin/projects/" + slug);
  return { success: "Media added to the draft." };
}
