import SessionControls from "./session-controls";
import styles from "./admin.module.css";

export default function Security({ email }: { email?: string }) {
  return <>
    <div className={styles.dashboardHeading}><div><small>Workspace / Security</small><h1>Security</h1></div></div>
    <div className={styles.dashboardSecondary}>
      <section className={styles.dashboardPanel}>
        <h2>Verified owner account</h2>
        <p>{email || "Signed in to Soulmarks Admin"}</p>
        <p>Two-step verification is active for this session.</p>
      </section>
      <section className={styles.dashboardPanel}>
        <h2>Other sign-ins</h2>
        <SessionControls/>
      </section>
    </div>
  </>;
}
