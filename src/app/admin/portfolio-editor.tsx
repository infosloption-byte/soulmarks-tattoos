import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { listPortfolioRecords } from "@/lib/admin/portfolio-repository";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { originalProjects } from "@/lib/portfolio/public";
import { categories, homepageProjectLimit, isSlug, mediaBucket, mediaPath, portfolioTag, uploadTypes, type PortfolioItem } from "@/lib/portfolio/model";
import PortfolioTable from "./portfolio-table";

export type SaveResult = { slug?: string; revision?: number; error?: string };

const field = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const parse = (value: string) => { try { return JSON.parse(value || "[]") as unknown; } catch { return null; } };
function refreshPortfolio(slug: string, publicChanged: boolean) {
  revalidatePath("/admin/portfolio");
  if (!publicChanged) return;
  updateTag(portfolioTag);
  for (const path of ["/", "/works", "/works/" + slug, "/sitemap.xml", "/portfolio.json", "/llms.txt", "/llms-full.txt", "/ai/works-" + slug + ".md", "/ai/works.md"]) revalidatePath(path);
}

async function setHomepageProject(slug: string, enabled: boolean): Promise<{ error?: string }> {
  "use server";
  const { client } = await requireVerifiedOwner();
  if (typeof slug !== "string" || !isSlug(slug) || typeof enabled !== "boolean") {
    return { error: "Invalid homepage selection." };
  }
  const { data: settings, error } = await client.from("soulmarks_homepage")
    .select("featured,revision").eq("id", 1).single();
  if (error || !settings) return { error: "Homepage settings are unavailable. Try again." };

  const selected = settings.featured as string[];
  if (selected.includes(slug) === enabled) return {};
  if (enabled) {
    if (selected.length >= homepageProjectLimit) {
      return { error: "Four projects are already featured. Turn one off first." };
    }
    const { data: project, error: projectError } = await client.from("soulmarks_portfolio")
      .select("live").eq("slug", slug).maybeSingle();
    const original = originalProjects.some(item => item.slug === slug);
    if (projectError || project?.live?.archived || (!project?.live && !original)) {
      return { error: "Publish this project before adding it to the homepage." };
    }
  }
  const featured = enabled ? [...selected, slug] : selected.filter(item => item !== slug);
  const { data: updated, error: updateError } = await client.from("soulmarks_homepage")
    .update({ featured, revision: settings.revision + 1 }).eq("id", 1)
    .eq("revision", settings.revision).select("id").maybeSingle();
  revalidatePath("/admin/portfolio");
  if (updateError || !updated) return { error: "The homepage selection changed. Try again." };
  updateTag(portfolioTag);
  revalidatePath("/");
  return {};
}

async function save(form: FormData): Promise<SaveResult> {
  "use server";
  const { client } = await requireVerifiedOwner();
  const intent = field(form, "intent");
  const title = field(form, "name");
  const raw = parse(field(form, "tags"));
  const controls = intent === "archive" || intent === "publish";
  if (!controls && (!title || title.length > 160 || !Array.isArray(raw) || !raw.length ||
    raw.length > 20 || raw.some(tag => typeof tag !== "string" || !tag.trim() || tag.length > 60))) {
    return { error: "Enter a title and select at least one tattoo type." };
  }
  const tags: string[] = Array.isArray(raw) ? [...new Set(raw.map(tag => String(tag).trim()))] : [];
  const initial = { title, name: title, tags, description: title + " · " + tags.join(", "),
    genre: tags[0] ?? "", category: Object.entries(categories).find(([, label]) => tags.includes(label))?.[0] ?? "other",
    real: true, concept: null, media: [], coverIndex: 0, order: 100 };
  const slugField = field(form, "slug");
  if (slugField && !isSlug(slugField)) return { error: "This project URL is invalid." };
  const original = originalProjects.find(project => project.slug === slugField);
  if (intent === "prepare") {
    let slug = slugField || title.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,52).replace(/-$/,"") || "project";
    if (slugField && !original) return { error: "Reopen this project before editing it." };
    const base = slug;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!slugField && (attempt || originalProjects.some(project => project.slug === slug))) slug = base + "-" + randomUUID().slice(0,8);
      const draft = original ? { ...original, name: original.title, tags: [categories[original.category]] } : initial;
      const { error } = await client.from("soulmarks_portfolio").insert({ slug, draft, position: original?.position ?? 100 });
      if (!error) return { slug, revision: 0 };
      if (error.code !== "23505" || slugField) break;
    }
    return { error: "The project draft could not be created. Refresh and try again." };
  }
  if (!slugField || !["save", "save-and-publish", "archive", "publish"].includes(intent)) return { error: "Invalid project action." };
  const { data: existing, error: readError } = await client.from("soulmarks_portfolio")
    .select("revision,draft,live").eq("slug", slugField).maybeSingle();
  const revision = field(form, "revision");
  if (readError || (existing ? String(existing.revision) !== revision : revision !== "" || !original)) {
    return { error: "The project changed elsewhere. Reopen it before saving." };
  }
  const current = existing?.draft ?? original;
  if (!current) return { error: "This project is unavailable." };
  if (controls) {
    const archived = intent === "archive";
    const draft = { ...current, name: current.name ?? current.title };
    if (!archived && !draft.media?.length) return { error: "Add at least one photo or video and save before publishing." };
    const live = archived ? { archived: true } : draft;
    const result = existing
      ? await client.from("soulmarks_portfolio").update({ live, revision: existing.revision + 1 }).eq("slug",slugField)
          .eq("revision",existing.revision).select("slug").maybeSingle()
      : await client.from("soulmarks_portfolio").insert({ slug: slugField, draft, live, position: original?.position }).select("slug").maybeSingle();
    if (result.error || !result.data) return { error: "The project could not be updated. Reopen it and try again." };
    refreshPortfolio(slugField, true);
    return { slug: slugField };
  }
  if (!existing) return { error: "Save the draft before attaching files." };

  const removed = parse(field(form,"removed"));
  const uploaded = parse(field(form,"uploaded"));
  if (!Array.isArray(removed) || !removed.every(Number.isInteger) || !Array.isArray(uploaded) ||
      uploaded.length > 24 || !uploaded.every(file => typeof file === "string") || new Set(uploaded).size !== uploaded.length) {
    return { error: "The selected media could not be saved." };
  }
  const previous = (current.media ?? []) as PortfolioItem[];
  const media = previous.filter((_, index) => !removed.includes(index));
  const publishing = intent === "save-and-publish";
  if (publishing && !media.length && !uploaded.length) {
    return { error: "Add at least one photo or video before publishing." };
  }
  if (media.length + uploaded.length > 24) return { error: "A project can hold up to 24 photos and videos." };
  for (const file of uploaded) {
    const path = mediaPath(slugField, file);
    if (!path || media.some(item => item.path === path)) return { error: "An uploaded file could not be identified." };
    const { data: stored, error } = await client.storage.from(mediaBucket).info(path);
    const mime = stored?.contentType;
    const format = mime && Object.hasOwn(uploadTypes,mime) ? uploadTypes[mime as keyof typeof uploadTypes] : undefined;
    if (error || !stored?.size || !format || stored.size > format.limit || !file.endsWith("." + format.extension)) {
      return { error: "An upload is incomplete or has an unsupported format." };
    }
    const alt = title + " — " + (format.type === "video" ? "video " : "photo ") + (media.length + 1);
    media.push({ path, type: format.type, src: "/portfolio-media/" + path,
      downloadHref: "/portfolio-media/" + path + "?download=1", alt, caption: alt, download: true });
  }
  const previousCover = previous[current.coverIndex ?? 0];
  const retainedCover = media.indexOf(previousCover);
  const coverIndex = retainedCover >= 0 && previousCover.type !== "video" ? retainedCover :
    Math.max(0, media.findIndex(item => item.type !== "video"));
  const oldTitle = current.title ?? current.name;
  const generatedDescription = oldTitle + " · " + (current.tags ?? []).join(", ");
  const draft = { ...current, ...initial, real: current.real ?? true, concept: current.concept ?? null,
    description: current.description && current.description !== generatedDescription ? current.description : initial.description,
    media, coverIndex, order: current.order ?? 100 };
  const { data, error } = await client.from("soulmarks_portfolio")
    .update({ draft, ...(publishing ? { live: draft } : {}), revision: existing.revision + 1 })
    .eq("slug", slugField).eq("revision", existing.revision).select("slug").maybeSingle();
  if (error || !data) return { error: "The draft could not be saved. Reopen the project before continuing." };
  refreshPortfolio(slugField, publishing);
  return { slug: slugField };
}

export default async function PortfolioEditor() {
  const { client } = await requireVerifiedOwner();
  const [records, { data: homepage }] = await Promise.all([
    listPortfolioRecords(client),
    client.from("soulmarks_homepage").select("featured").eq("id", 1).maybeSingle(),
  ]);
  const originals = originalProjects.filter(project => !records.some(row => row.slug === project.slug)).map(project => ({
    slug: project.slug, position: project.position, revision: null,
    draft: { ...project, name: project.title, tags: [categories[project.category]] },
    live: true, legacy: true,
  }));
  const paths = records.flatMap(row => ((row.draft.media ?? []) as PortfolioItem[]).flatMap(item => item.path ? [item.path] : []));
  const { data } = paths.length ? await client.storage.from(mediaBucket).createSignedUrls(paths, 300) : { data: [] };
  const previews = Object.fromEntries((data ?? []).flatMap(asset => asset.path && asset.signedUrl ? [[asset.path, asset.signedUrl]] : []));
  const rows = records.map(row => {
    const original = originalProjects.find(project => project.slug === row.slug);
    const { live } = row;
    const draft = { ...original, ...row.draft, name: row.draft.name ?? row.draft.title ?? row.slug };
    return { ...row, draft, live: live ?? Boolean(original) };
  });
  return <PortfolioTable records={[...rows, ...originals].sort((a,b) => a.position-b.position)} save={save}
    previews={previews} homepage={homepage?.featured ?? null} setHomepageProject={setHomepageProject}/>;
}
