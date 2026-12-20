"use client";
import {useState,useRef,useEffect} from "react";
import {createPortal} from "react-dom";
import { ProjectForm } from "./portfolio-upload-form";
import type { SaveResult } from "./portfolio-editor";
import { homepageProjectLimit, type PortfolioItem } from "@/lib/portfolio/model";
import { tattooTypes } from "@/lib/portfolio/tattoo-types";
import styles from "./admin.module.css";
type Row={slug:string;position:number;revision:number|null;draft:Record<string,unknown>;live:unknown;legacy?:boolean};
const types = tattooTypes.map(([, label]) => label);
function projectStatus(row: Row) {
  if (!row.live) return "draft";
  return typeof row.live === "object" && "archived" in row.live ? "archived" : "published";
}
const statusNames = { all: "All statuses", draft: "Draft", published: "Published", archived: "Archived" } as const;
export default function PortfolioTable({records, save, previews, homepage, setHomepageProject}: {
  records: Row[];
  save: (form: FormData) => Promise<SaveResult>;
  previews: Record<string, string>;
  homepage: string[] | null;
  setHomepageProject: (slug: string, enabled: boolean) => Promise<{ error?: string }>;
}){
const [homepageBusy, setHomepageBusy] = useState(false);
const [homepageError, setHomepageError] = useState("");
async function toggleHomepage(row: Row) {
  if (homepageBusy || !homepage) return;
  setHomepageBusy(true);
  setHomepageError("");
  try {
    const result = await setHomepageProject(row.slug, !homepage.includes(row.slug));
    if (result.error) setHomepageError(result.error);
  } catch {
    setHomepageError("Could not update the homepage. Try again.");
  } finally {
    setHomepageBusy(false);
  }
}
const [menu,setMenu]=useState<{row:Row;x:number;y:number}|null>(null);const menuRef=useRef<HTMLDivElement>(null);
useEffect(()=>{if(!menu)return;const close=()=>setMenu(null);const outside=(e:PointerEvent)=>{if(!menuRef.current?.contains(e.target as Node))close()};const key=(e:KeyboardEvent)=>{if(e.key==="Escape")close()};document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);window.addEventListener("resize",close);window.addEventListener("scroll",close,true);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key);window.removeEventListener("resize",close);window.removeEventListener("scroll",close,true)}},[menu]);
const [statusMenu,setStatusMenu]=useState<{x:number;y:number;width:number}|null>(null);const statusRef=useRef<HTMLDivElement>(null);const statusTrigger=useRef<HTMLButtonElement>(null);
useEffect(()=>{if(!statusMenu)return;const close=()=>setStatusMenu(null);const outside=(e:PointerEvent)=>{if(!statusRef.current?.contains(e.target as Node)&&!statusTrigger.current?.contains(e.target as Node))close()};const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){close();statusTrigger.current?.focus()}};document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);window.addEventListener("resize",close);window.addEventListener("scroll",close,true);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key);window.removeEventListener("resize",close);window.removeEventListener("scroll",close,true)}},[statusMenu]);
const [view,setView]=useState(false);const [query,setQuery]=useState("");const [status,setStatus]=useState<keyof typeof statusNames>("all");const [selected,setSelected]=useState<Row|null>(null);const [tags,setTags]=useState<string[]>([]);const [error,setError]=useState("");const [busy,setBusy]=useState(false);const dialog=useRef<HTMLDialogElement>(null);
function open(row:Row,readOnly=false){setView(readOnly);setSelected(row);setTags(Array.isArray(row.draft.tags)?row.draft.tags.filter((x):x is string=>typeof x==="string"):[]);setError("");dialog.current?.showModal()}
const filtered=records.filter(r=>(String(r.draft.name)+" "+String(r.draft.tags??"")+" "+r.slug).toLowerCase().includes(query.toLowerCase())&&(status==="all" || status===projectStatus(r)));
return <><div className={styles.dashboardHeading}><div><div style={{fontSize:12,color:"#a5a5ad"}}>Workspace / portfolio</div><h1 style={{fontSize:30}}>Portfolio</h1></div><button className={styles.secondary} onClick={()=>open({slug:"",position:100,revision:null,draft:{},live:null})}>+ New Project</button></div><section className={styles.portfolioTable}><div className={styles.portfolioTools}><strong>Projects ({records.length})</strong><input aria-label="Search projects" placeholder="Search projects…" value={query} onChange={e=>setQuery(e.target.value)}/><button ref={statusTrigger} type="button" aria-label="Filter status" aria-expanded={!!statusMenu} onClick={e=>{const rect=e.currentTarget.getBoundingClientRect();const width=Math.max(180,rect.width);setMenu(null);setStatusMenu(statusMenu?null:{width,x:Math.max(8,Math.min(rect.right-width,window.innerWidth-width-8)),y:rect.bottom+195>window.innerHeight?Math.max(8,rect.top-195):rect.bottom+8})}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,minWidth:150,background:"#181616",color:"#f5eee7",border:"1px solid #64554e",borderRadius:8,padding:9,font:"inherit",cursor:"pointer"}}>{statusNames[status]}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m6 9 6 6 6-6"/></svg></button>{statusMenu&&createPortal(<div ref={statusRef} style={{position:"fixed",left:statusMenu.x,top:statusMenu.y,width:statusMenu.width,zIndex:1000,background:"#231f1e",color:"#f5eee7",border:"1px solid #514640",borderRadius:12,padding:8,boxShadow:"0 12px 32px #0008"}}>{(Object.keys(statusNames) as (keyof typeof statusNames)[]).map(value=><button key={value} type="button" aria-pressed={status===value} onClick={()=>{setStatus(value);setStatusMenu(null);statusTrigger.current?.focus()}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,width:"100%",padding:"10px 8px",border:0,borderRadius:6,background:status===value?"#39312d":"transparent",color:"inherit",font:"inherit",textAlign:"left",cursor:"pointer"}} onMouseEnter={e=>{e.currentTarget.style.background="#39312d"}} onMouseLeave={e=>{e.currentTarget.style.background=status===value?"#39312d":"transparent"}}>{statusNames[value]}{status===value&&<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d0b28d" strokeWidth="2"><path d="m5 12 4 4L19 6"/></svg>}</button>)}</div>,document.body)}</div>
<div className={styles.homepageSummary}>
  {homepage ? <span role="status">{homepage.length} / {homepageProjectLimit} featured on homepage</span> : <span>Homepage settings unavailable</span>}
  {homepageError && <span role="alert" className={styles.error}>{homepageError}</span>}
</div>
<div style={{overflowX:"auto"}}><table><thead><tr>{["Project","Tattoo types","Classification","Status","Order","Homepage","Actions"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{filtered.map(r=><tr key={r.slug}><td><strong>{String(r.draft.name??r.slug)}</strong><small>{r.slug}</small></td><td>{Array.isArray(r.draft.tags)?r.draft.tags.join(", "):String(r.draft.genre??"—")}</td><td>{r.draft.real?"Studio work":"Design concept"}</td><td>{statusNames[projectStatus(r)]}{r.legacy?" · Website":""}</td><td>{r.position}</td>
<td><button type="button" role="switch" aria-checked={homepage?.includes(r.slug) ?? false}
  aria-label={"Show " + String(r.draft.name ?? r.slug) + " on homepage"}
  title={projectStatus(r) === "published" ? undefined : "Publish this project to feature it"}
  disabled={homepageBusy || !homepage || projectStatus(r) !== "published"}
  className={styles.homepageSwitch} onClick={() => void toggleHomepage(r)}><span/></button></td>
<td><button type="button" aria-label={"Actions for "+r.slug} aria-expanded={menu?.row.slug===r.slug} onPointerDown={e=>e.stopPropagation()} onClick={e=>{const rect=e.currentTarget.getBoundingClientRect();setStatusMenu(null);setMenu(menu?.row.slug===r.slug?null:{row:r,x:Math.max(8,Math.min(rect.right-220,window.innerWidth-228)),y:rect.bottom+8+156>window.innerHeight?Math.max(8,rect.top-164):rect.bottom+8})}} style={{background:"transparent",border:0,color:"inherit",cursor:"pointer",fontSize:22,padding:"4px 12px"}}>⋯</button></td></tr>)}</tbody></table>{!filtered.length&&<p>No matching projects.</p>}</div>
{menu&&createPortal(<div ref={menuRef} style={{position:"fixed",left:menu.x,top:menu.y,width:220,zIndex:1000,background:"#231f1e",color:"#f5eee7",border:"1px solid #514640",borderRadius:12,padding:8,boxShadow:"0 12px 32px #0008"}}>{[{label:"View project",icon:"eye",disabled:false,action:()=>open(menu.row,true)},{label:"Edit project",icon:"edit",disabled:false,action:()=>open(menu.row)},{label:"Archive project",icon:"trash",disabled:projectStatus(menu.row)==="archived",action:()=>open(menu.row,true)}].map(item=><div key={item.icon} style={item.icon==="trash"?{borderTop:"1px solid #514640",marginTop:6,paddingTop:6}:undefined}><button type="button" disabled={item.disabled} title={item.disabled?"Not yet available":undefined} onClick={()=>{setMenu(null);item.action()}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 8px",border:0,borderRadius:6,background:"transparent",color:item.icon==="trash"?"#ed7777":"inherit",font:"inherit",textAlign:"left",cursor:item.disabled?"not-allowed":"pointer",opacity:item.disabled ? 0.55 : 1}} onMouseEnter={e=>{if(!item.disabled)e.currentTarget.style.background="#39312d"}} onMouseLeave={e=>{e.currentTarget.style.background="transparent"}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{item.icon==="eye"?<><path d="M2 12s4-8 10-8 10 8 10 8-4 8-10 8S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>:item.icon==="edit"?<path d="m15 5 4 4M4 20l5-1L21 7l-4-4L5 15z"/>:<><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></>}</svg>{item.label}</button></div>)}</div>,document.body)}<dialog
  ref={dialog}
  className={view ? `${styles.projectDialog} ${styles.projectViewDialog}` : styles.projectDialog}
  aria-labelledby="portfolio-dialog-title"
  onClose={() => setSelected(null)}
  onCancel={event => { if (busy) event.preventDefault(); }}
>
  {selected && <>
    <div className={styles.portfolioTools}>
      <h2 id="portfolio-dialog-title">{view ? "Project details" : selected.slug ? "Edit project" : "New project"}</h2>
      <button type="button" className={styles.secondary} disabled={busy} onClick={() => dialog.current?.close()} aria-label="Close">×</button>
    </div>
    {view ? <div className={styles.projectView}>
      <div className={styles.projectViewHeader}>
        <div>
          <h3>{String(selected.draft.name ?? selected.slug)}</h3>
          {!!selected.draft.description && <p>{String(selected.draft.description)}</p>}
        </div>
        <span className={styles.projectViewStatus}>{statusNames[projectStatus(selected)]}</span>
      </div>
      {tags.length > 0 && <ul className={styles.projectViewTags} aria-label="Tattoo types">
        {tags.map(tag => <li key={tag}>{tag}</li>)}
      </ul>}
      <div className={styles.projectViewGallery} aria-label="Project gallery">
        {((selected.draft.media ?? []) as PortfolioItem[]).map((item, index) => {
          const url = item.path ? previews[item.path] : item.src;
          const label = item.caption || item.alt || (item.type === "video" ? "Video " : "Image ") + (index + 1);
          return <figure key={item.src ?? index} className={styles.projectViewMedia}>
            {url ? item.type === "video"
              ? <video src={url} poster={item.poster} controls preload="metadata" playsInline aria-label={label}>
                  {item.captions && <track kind="captions" src={item.captions} srcLang="en" label="English"/>}
                </video>
              : <a href={url} target="_blank" rel="noopener noreferrer" aria-label={"Open " + label}>
                  <img src={url} alt={item.alt || label}/>
                </a>
              : <p>Preview unavailable</p>}
            <figcaption>{label}</figcaption>
          </figure>;
        })}
      </div>
      {!((selected.draft.media ?? []) as PortfolioItem[]).length && <p>No photos or videos added.</p>}
      {error && <p role="alert">{error}</p>}
      <div className={styles.projectDialogActions}>
        {projectStatus(selected) === "published" && <a className={styles.secondary} href={"/works/" + selected.slug + "/"}>View public project ↗</a>}
        {projectStatus(selected) !== "archived" && <button type="button" className={styles.secondary} disabled={busy} onClick={async () => {
          if (!window.confirm("Archive this project? It will be removed from the public gallery and can be republished later.")) return;
          const data = new FormData();
          data.set("intent", "archive");
          data.set("slug", selected.slug);
          data.set("revision", String(selected.revision ?? ""));
          setBusy(true);
          setError("");
          try {
            const result = await save(data);
            if (result.error) setError(result.error);
            else dialog.current?.close();
          } catch {
            setError("Project could not be archived. Refresh and try again.");
          } finally {
            setBusy(false);
          }
        }}>Archive project</button>}
        <button type="button" className={styles.primary} disabled={busy} onClick={async () => {
          const data = new FormData();
          data.set("intent", "publish");
          data.set("slug", selected.slug);
          data.set("revision", String(selected.revision ?? ""));
          setBusy(true);
          setError("");
          try {
            const result = await save(data);
            if (result.error) setError(result.error);
            else dialog.current?.close();
          } catch {
            setError("Project could not be published. Try again.");
          } finally {
            setBusy(false);
          }
        }}>Publish saved draft</button>
      </div>
    </div> : <ProjectForm
      key={selected.slug}
      project={selected}
      initialTags={tags}
      types={types}
      previews={previews}
      save={save}
      onBusy={setBusy}
      onClose={() => dialog.current?.close()}
    />}
  </>}
</dialog></section></>
}
