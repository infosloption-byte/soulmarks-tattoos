import { listPortfolioRecords, savePortfolioDraft } from "@/lib/admin/portfolio-repository";
import { revalidatePath } from "next/cache";
import styles from "./admin.module.css";

async function save(form: FormData) {
  "use server";
  const slug = String(form.get("slug") ?? "");
  const revision = String(form.get("revision") ?? "");
  const records = revision === "" ? [] : await listPortfolioRecords();
  const existing = records.find(r => r.slug === slug);
  if (revision !== "" && !existing) throw new Error("Project not found");
  await savePortfolioDraft(slug, {...(existing?.draft ?? {}), name:String(form.get("name") ?? "").trim(), description:String(form.get("description") ?? "").trim().slice(0,10000), real:form.get("real")==="on"}, Number(form.get("position")), revision === "" ? null : Number(revision));
  revalidatePath("/admin/portfolio");
}

export default async function PortfolioEditor(){
  const records = await listPortfolioRecords();
  const fields = (record?: (typeof records)[number]) => <div style={{display:"grid",gap:12}}>
    <input type="hidden" name="revision" value={record?.revision ?? ""}/>
    <label>URL slug<input name="slug" required maxLength={64} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={record?.slug ?? ""} readOnly={!!record}/></label>
    <label>Project title<input name="name" required maxLength={160} defaultValue={record?.draft?.name ?? ""}/></label>
    <label>Description<textarea name="description" maxLength={10000} rows={4} defaultValue={record?.draft?.description ?? ""}/></label>
    <label>Display order<input type="number" name="position" min={0} max={999} required defaultValue={record?.position ?? 100}/></label>
    <label><input type="checkbox" name="real" defaultChecked={record?.draft?.real === true}/> Studio work</label>
    <button className={styles.secondary}>Save draft</button>
  </div>;
  return <section style={{display:"grid",gap:16}}><p>Database-backed drafts. Public website publishing is not connected yet.</p><details style={{background:"#231f1e",padding:20,borderRadius:12}}><summary>+ New project</summary><form action={save} className={styles.portfolioForm}>{fields()}</form></details><h2>Saved projects ({records.length})</h2>{records.length===0 && <p>No database projects yet. Existing website projects remain unchanged.</p>}{records.map(record=><details key={record.slug} style={{background:"#231f1e",padding:20,borderRadius:12}}><summary>{record.draft?.name ?? record.slug} — {record.live ? "Published record" : "Draft"}</summary><form action={save} className={styles.portfolioForm}>{fields(record)}</form></details>)}</section>;
}
