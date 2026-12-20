import { requireVerifiedOwner } from "@/lib/admin/access";
import { portfolioOrder, projectInfo } from "@/lib/seo";
import { signOut } from "./actions";
import styles from "./admin.module.css";

export default async function AdminPage() {
  await requireVerifiedOwner();

  return (
    <main id="admin-content" className={styles.dashboard}>
      <div className={styles.dashboardHeading}>
        <h1>Studio admin</h1>
        <form action={signOut}>
          <button type="submit" className={styles.secondary}>Sign out</button>
        </form>
      </div>
      <section className={styles.projects} aria-labelledby="portfolio-heading">
        <h2 id="portfolio-heading">Published portfolio</h2>
        <ul className={styles.projectList}>
          {portfolioOrder.map(slug => {
            const project = projectInfo[slug];
            return (
              <li key={slug}>
                <span>
                  <strong>{project.name}</strong>
                  <span className={styles.projectType}>
                    {project.real ? "Studio work" : "Design concept"}
                  </span>
                </span>
                <a href={"/works/" + slug + "/"} aria-label={"View " + project.name}>View project ↗</a>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
