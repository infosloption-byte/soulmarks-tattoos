import { requireVerifiedOwner } from "@/lib/admin/access";
import { getPublicPortfolio } from "@/lib/portfolio/public";
import { signOut } from "./actions";
import styles from "./admin.module.css";

export default async function AdminPage() {
  await requireVerifiedOwner();
  const projects = await getPublicPortfolio();

  return (
    <main id="admin-content" className={styles.dashboard}>
      <div className={styles.dashboardHeading}>
        <h1>Studio admin</h1>
        <form action={signOut}>
          <button type="submit" className={styles.secondary}>Sign out</button>
        </form>
      </div>
      <section className={styles.projects} aria-labelledby="portfolio-heading">
        <h2 id="portfolio-heading">Portfolio</h2>
        <p><a href="/admin/projects/">Manage portfolio projects ↗</a></p>
        <ul className={styles.projectList}>
          {projects.map(project => {
            const { slug } = project;
            return (
              <li key={slug}>
                <span>
                  <strong>{project.title}</strong>
                  <span className={styles.projectType}>
                    {project.real ? "Studio work" : "Design concept"}
                  </span>
                </span>
                <a href={"/works/" + slug + "/"} aria-label={"View " + project.title}>View project ↗</a>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
