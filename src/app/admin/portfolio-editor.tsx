import { revalidatePath, updateTag } from "next/cache";
import { listPortfolioRecords } from "@/lib/admin/portfolio-repository";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { originalProjects } from "@/lib/portfolio/public";
import { categories, isSlug, mediaBucket, portfolioTag, type PortfolioItem, type Category } from "@/lib/portfolio/model";
import PortfolioTable from "./portfolio-table";

function field(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

async function save(form: FormData) {
  "use server";
  const { client } = await requireVerifiedOwner();
  const slug = field(form, "slug");
  if (!isSlug(slug)) throw new Error("Invalid project URL.");

  const revision = field(form, "revision");
  const { data: existing, error: readError } = await client.from("soulmarks_portfolio")
    .select("slug,revision,position,draft,live").eq("slug", slug).maybeSingle();
  if (readError || (revision !== "" && existing?.revision !== Number(revision)) || (revision === "" && existing)) {
    throw new Error("Project changed. Reload and try again.");
  }
  const original = originalProjects.find(project => project.slug === slug);
  if (original && !existing && field(form, "original") !== "1") throw new Error("That URL belongs to an existing project.");
  const current = existing?.draft ?? original;
  const intent = field(form, "intent");
  const archived = intent === "archive";
  if (!["save", "publish", "archive"].includes(intent) || (archived && !current)) throw new Error("Invalid project action.");

  const title = field(form, "name");
  const description = field(form, "description");
  const raw: unknown = JSON.parse(field(form, "tags") || "[]");
  if (!Array.isArray(raw) || raw.length > 20 || raw.some(tag => typeof tag !== "string" || !tag.trim() || tag.length > 60)) {
    throw new Error("Invalid tattoo types.");
  }
  const tags: string[] = [...new Set(raw.map(tag => tag.trim()))];
  const matched = Object.entries(categories).find(([,label]) => tags.includes(label));
  const category = (matched?.[0] ?? "other") as Category;
  const position = existing?.position ?? original?.position ?? 100;
  const entries = ((current?.media ?? []) as PortfolioItem[]).map((item, index) => ({
    item: { ...item, alt: form.has("alt-" + index) ? field(form, "alt-" + index) : item.alt,
      caption: form.has("caption-" + index) ? field(form, "caption-" + index) : item.caption },
    index,
    position: Number(field(form, "media-order-" + index) || index + 1),
  })).filter(entry => !form.has("remove-" + entry.index)).sort((a, b) => a.position - b.position || a.index - b.index);
  const media = entries.map(entry => entry.item);
  const coverIndex = Math.max(0, entries.findIndex(entry => entry.index === Number(field(form, "cover") || current?.coverIndex || 0)));
  const draft = archived ? current : { name: title, title, description, tags, genre: tags[0] ?? "",
    category, real: form.get("real") === "on", concept: current?.concept ?? null, media, coverIndex, order: position };
  if (!archived && (!title || title.length > 160 || description.length > 10000 ||
    media.some(item => (item.alt?.length ?? 0) > 250 || (item.caption?.length ?? 0) > 250))) {
    throw new Error("Check the project title, description and media labels.");
  }
  if (intent === "publish" && (!description || !tags.length || !media.length || media[coverIndex]?.type === "video" ||
      media.some(item => item.type === "image" && !item.alt))) {
    throw new Error("Publishing requires a description, a tattoo type, a cover image and alt text for every photo.");
  }

  const live = archived ? { archived: true } : intent === "publish" ? draft : undefined;
  const changes = { draft, ...(live === undefined ? {} : { live }) };
  if (existing) {
    const { data, error } = await client.from("soulmarks_portfolio").update({ ...changes, revision: existing.revision + 1 })
      .eq("slug", slug).eq("revision", existing.revision).select("slug").maybeSingle();
    if (error || !data) throw new Error("Project changed or could not be saved. Refresh and try again.");
  } else {
    const { error } = await client.from("soulmarks_portfolio").insert({ ...changes, slug, position });
    if (error) throw new Error("The project could not be created.");
  }

  revalidatePath("/admin/portfolio");
  if (live !== undefined) {
    updateTag(portfolioTag);
    for (const path of ["/", "/works", "/works/" + slug, "/sitemap.xml", "/portfolio.json", "/llms.txt", "/llms-full.txt", "/ai/works-" + slug + ".md", "/ai/works.md"]) revalidatePath(path);
  }
}

export default async function PortfolioEditor() {
  const { client } = await requireVerifiedOwner();
  const records = await listPortfolioRecords(client);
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
  return <PortfolioTable records={[...rows, ...originals].sort((a,b) => a.position-b.position)} save={save} previews={previews}/>;
}
