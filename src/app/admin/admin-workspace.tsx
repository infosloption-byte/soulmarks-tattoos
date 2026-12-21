import PortfolioEditor from "./portfolio-editor";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { signOut } from "./actions";
import styles from "./admin.module.css";
import DashboardShell from "./dashboard-shell";
import Dashboard from "./dashboard";
import Inquiries from "./inquiries";
import Stories from "./stories";
import MediaLibrary from "./media-library";
import WorkspaceSettings, { preferredDashboardDays } from "./workspace-settings";
import Security from "./security";

type Search = Record<string, string | string[] | undefined>;
const parameter = (query: Search, key: string) => typeof query[key] === "string" ? query[key] : "";

export default async function AdminWorkspace({ section = "overview", query = {} }: { section?: string; query?: Search }) {
  const access = await requireVerifiedOwner();
  const { client } = access;
  const range = parameter(query, "days");
  const days = section === "overview" && !["7", "30"].includes(range) ? await preferredDashboardDays() : range === "30" ? 30 : 7;
  const mediaFilter = parameter(query, "filter");
  const limit = Number(parameter(query, "page"));
  const page = Number.isSafeInteger(limit) && limit > 0 && limit <= 100_000 ? limit : 1;

  return <DashboardShell logout={<form action={signOut}>
    <button className={styles.secondary} title="Sign out" aria-label="Sign out">↪ <span className={styles.navLabel}>Sign out</span></button>
  </form>}>
    <div className={styles.modernContent}>
      {section === "overview" && <Dashboard client={client} days={days}/>}
      {section === "stories" && <Stories client={client}/>}
      {section === "portfolio" && <PortfolioEditor/>}
      {section === "inquiries" && <Inquiries client={client} search={parameter(query, "q")} filter={parameter(query, "status")} page={page}/>}
      {section === "media" && <MediaLibrary client={client} filter={["image","video","portfolio","stories"].includes(mediaFilter) ? mediaFilter : ""}/>}
      {section === "settings" && <WorkspaceSettings saved={parameter(query, "saved") === "1"}/>}
      {section === "security" && <Security access={access}/>}
    </div>
  </DashboardShell>;
}
