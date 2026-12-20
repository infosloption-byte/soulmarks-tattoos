import { requireVerifiedOwner } from "@/lib/admin/access";
import { originalProjects } from "@/lib/portfolio/public";
import type { PortfolioRecord } from "@/lib/portfolio/model";
import { editOriginal } from "./actions";
import { NewProjectForm } from "./forms";
import styles from "../admin.module.css";

export default async function AdminProjects({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { client } = await requireVerifiedOwner();
  const [{ data, error }, { status }] = await Promise.all([
    client.from("soulmarks_portfolio").select("*").order("position"),
    searchParams,
  ]);
  const records = (data ?? []) as PortfolioRecord[];
  const slugs = new Set(records.map(record => record.slug));

  return (
    <main className={styles.dashboard}>
      <a href="/admin/">← Studio admin</a>
      <h1>Portfolio projects</h1>
      {status === "archived" && <p role="status">Project archived.</p>}
      {(error || status === "unavailable") && <p role="alert" className={styles.error}>Portfolio changes could not be loaded. Refresh to try again.</p>}
      {!error && (
        <>
          <section className={styles.projects} aria-labelledby="edit-projects">
            <h2 id="edit-projects">Manage projects</h2>
            <ul className={styles.projectList}>
              {records.map(record => (
                <li key={record.slug}>
                  <span><strong>{record.draft.title}</strong><span className={styles.projectType}>
                    {record.live ? "archived" in record.live ? "Archived" : "Published" : originalProjects.some(project => project.slug === record.slug) ? "Published · draft edits" : "Draft"}
                  </span></span>
                  <a href={"/admin/projects/" + record.slug + "/"}>Edit project</a>
                </li>
              ))}
              {originalProjects.filter(project => !slugs.has(project.slug)).map(project => (
                <li key={project.slug}>
                  <span><strong>{project.title}</strong><span className={styles.projectType}>Published</span></span>
                  <form action={editOriginal}>
                    <input type="hidden" name="slug" value={project.slug} />
                    <button className={styles.secondary}>Edit project</button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
          <section className={styles.projects} aria-labelledby="create-project">
            <h2 id="create-project">Create a project</h2>
            <NewProjectForm />
          </section>
        </>
      )}
    </main>
  );
}
