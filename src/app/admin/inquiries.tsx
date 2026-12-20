import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireVerifiedOwner, createAdminClient } from "@/lib/admin/access";
import { inquiryStatuses, uuidPattern, type Inquiry, type InquiryStatus } from "@/lib/insights/model";
import InquiryTable from "./inquiry-table";
import styles from "./admin.module.css";

const pageSize = 25;

async function changeStatus(id: string, status: InquiryStatus, previous: InquiryStatus) {
  "use server";
  const { client } = await requireVerifiedOwner();
  if (typeof id !== "string" || !uuidPattern.test(id) ||
      !Object.hasOwn(inquiryStatuses, status) || !Object.hasOwn(inquiryStatuses, previous)) {
    return { error: "Choose a valid status." };
  }
  const { data, error } = await client.from("soulmarks_inquiries").update({ status })
    .eq("id", id).eq("status", previous).select("id").maybeSingle();
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin");
  if (error || !data) return { error: "The status could not be updated. Reopen the inquiry and try again." };
  return {};
}

export default async function Inquiries({ client, search, filter, page }: {
  client: Awaited<ReturnType<typeof createAdminClient>>;
  search: string;
  filter: string;
  page: number;
}) {
  const status = Object.hasOwn(inquiryStatuses, filter) ? filter : "";
  const name = search.trim().slice(0, 80);
  let query = client.from("soulmarks_inquiries")
    .select("id,created_at,name,contact,phone,style,placement,size,idea,source_path,status", { count: "exact" })
    .order("created_at", { ascending: false }).order("id");
  if (status) query = query.eq("status", status);
  if (name) query = query.ilike("name", "%" + name.replace(/[\\%_]/g, "\\$&") + "%");
  const { data, error, count } = await query.range((page - 1) * pageSize, page * pageSize - 1);
  const pages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  function href(next: number) {
    const params = new URLSearchParams();
    if (name) params.set("q", name);
    if (status) params.set("status", status);
    if (next > 1) params.set("page", String(next));
    return "/admin/inquiries/" + (params.size ? "?" + params : "");
  }

  return <>
    <div className={styles.dashboardHeading}>
      <div><small>Workspace / inquiries</small><h1>User Inquiries</h1></div>
    </div>
    <section className={styles.portfolioTable} aria-label="Consultation inbox">
      <form className={styles.portfolioTools} method="get" action="/admin/inquiries/">
        <strong>Consultations{typeof count === "number" ? " (" + count + ")" : ""}</strong>
        <input name="q" aria-label="Search customer name" placeholder="Search customer name…" defaultValue={name} maxLength={80}/>
        <select name="status" aria-label="Filter status" defaultValue={status}>
          <option value="">All statuses</option>
          {Object.entries(inquiryStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button className={styles.secondary} type="submit">Filter</button>
        {(name || status) && <Link href="/admin/inquiries/">Clear</Link>}
      </form>
      {error ? <p role="alert">The inbox is unavailable. Refresh to try again.</p> :
        <InquiryTable inquiries={(data ?? []) as Inquiry[]} changeStatus={changeStatus}
          empty={page > pages ? "This page is empty." : name || status ? "No matching inquiries." : "No inquiries yet. Consultation cards will appear here after submission."}/>}
      {!error && (pages > 1 || page > 1) && <nav className={styles.inquiryPagination} aria-label="Inquiry pages">
        {page > 1 && <Link href={href(Math.min(page - 1, pages))}>← Previous</Link>}
        <span>Page {page} of {pages}</span>
        {page < pages && <Link href={href(page + 1)}>Next →</Link>}
      </nav>}
    </section>
  </>;
}
