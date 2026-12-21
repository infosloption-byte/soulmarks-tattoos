import Link from "next/link";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireVerifiedOwner } from "@/lib/admin/access";
import styles from "./admin.module.css";

const rangeCookie = "soulmarks-dashboard-days";

export async function preferredDashboardDays() {
  return (await cookies()).get(rangeCookie)?.value === "30" ? 30 : 7;
}

async function saveSettings(fields: FormData) {
  "use server";
  await requireVerifiedOwner();
  const range = fields.get("days");
  if (range !== "7" && range !== "30") return;
  (await cookies()).set(rangeCookie, range, {
    path: "/admin", sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production", maxAge: 365 * 86400,
  });
  revalidatePath("/admin");
  revalidatePath("/admin/settings");
  redirect("/admin/settings/?saved=1");
}

export default async function WorkspaceSettings({ saved }: { saved: boolean }) {
  const days = await preferredDashboardDays();
  return <>
    <div className={styles.dashboardHeading}><div><small>Workspace / Settings</small><h1>Settings</h1></div></div>
    <div className={styles.dashboardSecondary}>
      <section className={styles.dashboardPanel}>
        <h2>Dashboard preferences</h2>
        <p>Choose which period opens by default in this browser.</p>
        <form className={styles.portfolioForm} action={saveSettings}>
          <label>Default reporting period <select name="days" defaultValue={days}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select></label>
          <button type="submit" className={styles.primary}>Save preference</button>
          {saved && <p role="status">Preference saved.</p>}
        </form>
      </section>
      <section className={styles.dashboardPanel}>
        <h2>Homepage content</h2>
        <p>Choose featured projects or manage the stories visitors see on the homepage.</p>
        <div className={styles.dashboardRange}><Link href="/admin/portfolio/">Featured projects</Link><Link href="/admin/stories/">Studio Stories</Link></div>
      </section>
    </div>
  </>;
}
