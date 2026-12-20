import { notFound } from "next/navigation";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { originalProjects } from "@/lib/portfolio/public";
import { isSlug, mediaBucket, type PortfolioRecord } from "@/lib/portfolio/model";
import { EditProjectForm, MediaUploadForm } from "../forms";
import styles from "../../admin.module.css";

export default async function ProjectEditor({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { client } = await requireVerifiedOwner();
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const [{ data, error }, { status }] = await Promise.all([
    client.from("soulmarks_portfolio").select("*").eq("slug", slug).maybeSingle(), searchParams,
  ]);
  if (error || !data) notFound();
  const record = data as PortfolioRecord;
  const paths = record.draft.media.flatMap(item => item.path ? [item.path] : []);
  const assets = paths.length ? await client.storage.from(mediaBucket).createSignedUrls(paths, 300) : null;
  const previews = Object.fromEntries((assets?.data ?? []).flatMap(item => item.path && item.signedUrl ? [[item.path, item.signedUrl]] : []));

  return (
    <main className={styles.dashboard}>
      <a href="/admin/projects/">← Portfolio projects</a>
      <h1>{record.draft.title}</h1>
      {status === "saved" && <p role="status">Draft saved.</p>}
      {status === "published" && <p role="status">Project published. <a href={"/works/" + slug + "/"}>View on the website ↗</a></p>}
      <section className={styles.projects} aria-labelledby="project-details">
        <h2 id="project-details">Edit draft</h2>
        <EditProjectForm key={record.revision} record={record} previews={previews} hasOriginal={originalProjects.some(project => project.slug === slug)} />
      </section>
      <section className={styles.projects} aria-labelledby="upload-media">
        <h2 id="upload-media">Upload media</h2>
        <p>Save any pending edits before adding a photo or video.</p>
        <MediaUploadForm slug={slug} />
      </section>
    </main>
  );
}
