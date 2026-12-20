import PortfolioEditor from "./portfolio-editor";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { signOut } from "./actions";
import styles from "./admin.module.css";
import DashboardShell from "./dashboard-shell";
import Dashboard from "./dashboard";
import Inquiries from "./inquiries";

type Search = Record<string, string | string[] | undefined>;
const modules: Record<string, string> = { media: "Media Library", settings: "Settings", security: "Security" };
const parameter = (query: Search, key: string) => typeof query[key] === "string" ? query[key] : "";

export default async function AdminWorkspace({ section = "overview", query = {} }: { section?: string; query?: Search }) {
  const { client } = await requireVerifiedOwner();
  const limit = Number(parameter(query, "page"));
  const page = Number.isSafeInteger(limit) && limit > 0 && limit <= 100_000 ? limit : 1;

  return <DashboardShell logout={<form action={signOut}>
    <button className={styles.secondary} title="Sign out" aria-label="Sign out">↪ <span className={styles.navLabel}>Sign out</span></button>
  </form>}>
    <div className={styles.modernContent}>
      {section === "overview" && <Dashboard client={client} days={parameter(query, "days") === "30" ? 30 : 7}/>}
      {section === "portfolio" && <PortfolioEditor/>}
      {section === "inquiries" && <Inquiries client={client} search={parameter(query, "q")} filter={parameter(query, "status")} page={page}/>}
      {modules[section] && <>
        <div className={styles.dashboardHeading}><div><small>Workspace / {section}</small><h1>{modules[section]}</h1></div></div>
        <section className={styles.dashboardPanel}><p>Management features planned for a later phase.</p></section>
      </>}
    </div>
  </DashboardShell>;
}
