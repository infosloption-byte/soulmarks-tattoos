import { listPortfolioRecords, savePortfolioDraft } from "@/lib/admin/portfolio-repository";
import { revalidatePath } from "next/cache";
import PortfolioTable from "./portfolio-table";
import { portfolioOrder, projectInfo } from "@/lib/seo";

async function save(form: FormData) {
  "use server";
  const slug = String(form.get("slug") ?? "");
  const revision = String(form.get("revision") ?? "");
  const records = revision === "" ? [] : await listPortfolioRecords();
  const existing = records.find(r => r.slug === slug);
  if (revision !== "" && !existing) throw new Error("Project not found");
  const raw: unknown = JSON.parse(String(form.get("tags") ?? "[]"));
  if (!Array.isArray(raw) || raw.length > 20 || raw.some(t=>typeof t!=="string" || t.length>60)) throw new Error("Invalid tags");
  await savePortfolioDraft(slug, {...(existing?.draft ?? {}), tags:raw, genre:raw[0] ?? "", name:String(form.get("name") ?? "").trim(), description:String(form.get("description") ?? "").trim().slice(0,10000), real:form.get("real")==="on"}, Number(form.get("position")), revision === "" ? null : Number(revision));
  revalidatePath("/admin/portfolio");
}

export default async function PortfolioEditor(){const records=await listPortfolioRecords();const legacy=portfolioOrder.filter(slug=>!records.some(r=>r.slug===slug)).map((slug)=>({slug,position:portfolioOrder.indexOf(slug),revision:null,draft:{...projectInfo[slug],tags:[projectInfo[slug].genre]},live:true,legacy:true}));return <PortfolioTable records={[...records,...legacy]} save={save}/>;}
