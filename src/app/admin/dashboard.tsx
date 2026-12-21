import Link from "next/link";
import { createAdminClient } from "@/lib/admin/access";
import { originalProjects } from "@/lib/portfolio/public";
import { type Insights, type Measurement, type TrafficDay } from "@/lib/insights/model";
import styles from "./admin.module.css";

const number = new Intl.NumberFormat("en-NZ");
const day = new Intl.DateTimeFormat("en-NZ", { day: "numeric", month: "short", timeZone: "UTC" });
function dateLabel(date: string) { return day.format(new Date(date + "T00:00:00Z")); }

function Breakdown({ title, rows, total, unit }: { title: string; rows: Measurement[]; total: number; unit: string }) {
  return <section className={styles.dashboardPanel}>
    <h2>{title}</h2>
    {rows.length ? <ul className={styles.breakdown}>
      {rows.map(({ label, total: value }) => <li key={label}>
        <span>{label}</span><strong>{number.format(value)}</strong>
        <meter min={0} max={total} value={value} aria-label={label + " share of " + unit}/>
      </li>)}
    </ul> : <p>No {unit} recorded in this period.</p>}
  </section>;
}

function Traffic({ days }: { days: TrafficDay[] }) {
  const peak = Math.max(1, ...days.map(entry => entry.views));
  const showEvery = days.length > 7 ? 5 : 1;
  return <section className={styles.dashboardPanel}>
    <h2>Daily traffic</h2>
    <p className={styles.chartLegend}><span>Page views</span><span>Sessions</span></p>
    <div className={styles.chartScroll}>
      <div className={styles.trafficChart} aria-hidden="true" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(14px, 1fr))` }}>
        {days.map(({ date, views, sessions }, index) => <div key={date} className={styles.trafficDay}>
          <div className={styles.trafficBars} title={`${dateLabel(date)} · ${views} views · ${sessions} sessions`}>
            <span style={{ height: (views / peak * 100) + "%" }}/>
            <span style={{ height: (sessions / peak * 100) + "%" }}/>
          </div>
          <small>{index % showEvery === 0 || index === days.length - 1 ? dateLabel(date) : ""}</small>
        </div>)}
      </div>
    </div>
    <details className={styles.trafficDetails}>
      <summary>Daily totals</summary>
      <table>
        <thead><tr><th scope="col">Date</th><th scope="col">Page views</th><th scope="col">Sessions</th></tr></thead>
        <tbody>{days.map(entry => <tr key={entry.date}><th scope="row">{dateLabel(entry.date)}</th>
          <td>{number.format(entry.views)}</td><td>{number.format(entry.sessions)}</td></tr>)}</tbody>
      </table>
    </details>
  </section>;
}

export default async function Dashboard({ client, days }: {
  client: Awaited<ReturnType<typeof createAdminClient>>;
  days: 7 | 30;
}) {
  const [{ data, error }, { data: projects, error: projectError }] = await Promise.all([
    client.rpc("soulmarks_dashboard", { days }),
    client.from("soulmarks_portfolio").select("slug,live"),
  ]);
  const insight = !error ? data as Insights | null : null;
  const published = new Set(originalProjects.map(project => project.slug));
  for (const project of projects ?? []) {
    if (project.live?.archived) published.delete(project.slug);
    else if (project.live) published.add(project.slug);
  }
  const metrics = [
    { label: "Page views", value: insight?.views },
    { label: "Sessions", value: insight?.sessions },
    { label: "Consultations", value: insight?.inquiries, hint: insight ? number.format(insight.newInquiries) + " new in inbox" : "", link: "/admin/inquiries/" },
    { label: "Published projects", value: projectError ? undefined : published.size, hint: "All time", link: "/admin/portfolio/" },
  ];
  return <>
    <div className={styles.dashboardHeading}>
      <div><small>Workspace / Dashboard</small><h1>Dashboard</h1><p>Website activity and studio inquiries · Auckland time</p></div>
      <nav className={styles.dashboardRange} aria-label="Reporting period">
        <Link href="/admin/?days=7" aria-current={days === 7 ? "page" : undefined}>Last 7 days</Link>
        <Link href="/admin/?days=30" aria-current={days === 30 ? "page" : undefined}>Last 30 days</Link>
      </nav>
    </div>
    <div className={styles.dashboardMetrics}>
      {metrics.map(({ label, value, hint, link }) => <section key={label} className={styles.dashboardPanel}>
        <h2>{link ? <Link href={link}>{label}</Link> : label}</h2>
        <strong className={styles.metricValue}>{typeof value === "number" ? number.format(value) : "—"}</strong>
        {hint && <small>{hint}</small>}
      </section>)}
    </div>
    {!insight ? <p role="alert">Website analytics are unavailable. Refresh to try again.</p> : <>
      {!insight.views && <p className={styles.dashboardEmpty}>No website traffic recorded in this period yet.</p>}
      <div className={styles.dashboardCharts}>
        <Traffic days={insight.daily}/>
        <Breakdown title="Traffic sources" rows={insight.sources} total={insight.sessions} unit="sessions"/>
      </div>
      <div className={styles.dashboardSecondary}>
        <Breakdown title="Top pages" rows={insight.pages} total={insight.views} unit="page views"/>
        <Breakdown title="Devices" rows={insight.devices} total={insight.sessions} unit="sessions"/>
        <section className={styles.dashboardPanel}>
          <h2>Engagement</h2>
          <p>Page views per session</p>
          <strong className={styles.metricValue}>{insight.sessions ? (insight.views / insight.sessions).toFixed(2) : "—"}</strong>
          <small>Sessions restart after 30 minutes without a page view.</small>
        </section>
      </div>
    </>}
  </>;
}
