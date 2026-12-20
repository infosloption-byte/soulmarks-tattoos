import { requireVerifiedOwner } from "@/lib/admin/access";
import { portfolioOrder, projectInfo } from "@/lib/seo";
import { signOut } from "./actions";
import styles from "./admin.module.css";

export default async function AdminPage() {
  await requireVerifiedOwner();
  const metrics = [["Total visitors","2,846","+12.8%","◎"],["Page views","8,429","+18.2%","▥"],["Portfolio projects","24","18 published","▧"],["Consultations","38","+8.4%","◇"]];
  const sources = [{name:"Organic search",value:42,color:"#d0b28d"},{name:"Instagram",value:30,color:"#829baf"},{name:"Direct",value:20,color:"#86ad9a"},{name:"Other",value:8,color:"#77737e"}];
  const panel = {background:"#202124",border:"1px solid #303136",borderRadius:12,padding:22,minWidth:0};
  return <main id="admin-content" style={{display:"flex",flexWrap:"wrap",minHeight:"calc(100vh - 80px)",background:"#17181b",color:"#f3f3f4"}}>
    <aside style={{flex:"1 1 210px",padding:18,background:"#111214",borderRight:"1px solid #303136"}}>
      <div style={{position:"sticky",top:18}}>
      <div style={{padding:"12px 10px 24px",display:"flex",gap:12,alignItems:"center"}}><span style={{background:"#d0b28d",color:"#181818",borderRadius:10,padding:12,fontWeight:800}}>S</span><div><strong>Soulmarks</strong><div style={{fontSize:12,color:"#a5a5ad"}}>Studio workspace</div></div></div>
      <nav aria-label="Admin navigation" style={{display:"grid",gap:6}}>
      <small style={{padding:"10px",color:"#a5a5ad",letterSpacing:1}}>WORKSPACE</small>
      {[["▦","Overview","overview"],["↗","Analytics","analytics"],["▤","Portfolio","portfolio"],["▧","Media Library","media"]].map(([icon,label,id],i)=><a key={id} href={"#"+id} style={{display:"flex",gap:12,padding:"11px 12px",borderRadius:8,textDecoration:"none",background:i===0?"#303136":"transparent",color:i===0?"#e2c6a3":"#c9c9cf"}}><span aria-hidden="true">{icon}</span>{label}</a>)}
      <small style={{padding:"24px 10px 8px",color:"#a5a5ad",letterSpacing:1}}>ACCOUNT</small>
      {[["⚙","Settings","settings"],["◇","Security","security"]].map(([icon,label,id])=><a key={id} href={"#"+id} style={{padding:"11px 12px",textDecoration:"none",color:"#c9c9cf"}}>{icon}　{label}</a>)}
      <a href="/" style={{padding:"11px 12px",textDecoration:"none"}}>↗　View website</a>
      <form action={signOut}><button className={styles.secondary} style={{width:"100%",textAlign:"left",borderColor:"#303136"}}>Sign out</button></form>
      </nav></div>
    </aside>
    <div style={{flex:"6 1 320px",minWidth:0,padding:"clamp(16px,2.8vw,40px)",maxWidth:1600}}>
      <section id="overview"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:24}}><div><div style={{fontSize:12,color:"#a5a5ad",marginBottom:8}}>Workspace / Overview</div><h1 style={{fontSize:30}}>Overview</h1><p style={{color:"#a5a5ad",margin:"8px 0 0"}}>Welcome back, Admin. Here is your studio at a glance.</p></div><div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{border:"1px solid #45464c",padding:"7px 12px",borderRadius:7,fontSize:12}}>Last 7 days</span><span style={{background:"#33343a",padding:"7px 12px",borderRadius:7,fontSize:12}}>Demo data</span></div></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,180px),1fr))",gap:14}}>
      {metrics.map(([label,value,change,icon])=><div key={label} style={panel}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,color:"#b8b8c0",fontSize:13}}>{label}<span aria-hidden="true" style={{background:"#303136",borderRadius:8,padding:"5px 10px",color:"#d0b28d"}}>{icon}</span></div><strong style={{fontSize:30,display:"block",margin:"12px 0 5px",fontVariantNumeric:"tabular-nums"}}>{value}</strong><small style={{color:"#91c4af"}}>{change}</small><small style={{color:"#a5a5ad",marginLeft:6}}>{label==="Portfolio projects"?"":"vs prior week"}</small></div>)}
      </div></section>
      <section id="analytics" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,320px),1fr))",gap:14,marginTop:20}}>
      <div style={panel}><div className={styles.dashboardHeading}><div><h2>Website traffic</h2><small style={{color:"#a5a5ad"}}>Daily visitors · illustrative</small></div><small style={{color:"#d0b28d"}}>● Visitors</small></div>
      <svg role="img" aria-label="Illustrative weekly traffic trending upward" viewBox="0 0 640 280" style={{width:"100%"}}>
      <defs><linearGradient id="traffic-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d0b28d" stopOpacity=".25"/><stop offset="1" stopColor="#d0b28d" stopOpacity="0"/></linearGradient></defs>
      {[30,80,130,180,230].map((y,i)=><g key={y}><line x1="45" x2="628" y1={y} y2={y} stroke="#3b3c42" strokeDasharray="4 5"/><text x="0" y={y+4} fill="#aaaab2" fontSize="12">{600-i*150}</text></g>)}
      <path d="M45 192 C80 190 105 135 142 148 S207 181 239 160 S300 65 336 85 S398 130 433 112 S495 54 530 60 S590 32 628 25 L628 230 L45 230 Z" fill="url(#traffic-fill)"/>
      <path d="M45 192 C80 190 105 135 142 148 S207 181 239 160 S300 65 336 85 S398 130 433 112 S495 54 530 60 S590 32 628 25" fill="none" stroke="#d0b28d" strokeWidth="3"/>
      {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=><text key={d} x={48+i*95} y="260" fill="#aaaab2" fontSize="13" textAnchor="middle">{d}</text>)}</svg></div>
      <div style={panel}><h2>Traffic sources</h2><small style={{color:"#a5a5ad"}}>Visitor acquisition · demo</small><div style={{width:142,height:142,margin:"20px auto",borderRadius:"50%",background:"conic-gradient(#d0b28d 0% 42%,#829baf 42% 72%,#86ad9a 72% 92%,#77737e 92% 100%)",display:"grid",placeItems:"center"}}><div style={{width:106,height:106,borderRadius:"50%",background:"#202124",display:"grid",placeContent:"center",textAlign:"center"}}><strong style={{fontSize:24}}>2,846</strong><small>Visitors</small></div></div>
      {sources.map(s=><div key={s.name} style={{display:"flex",alignItems:"center",gap:9,marginTop:10,fontSize:13}}><span style={{width:9,height:9,borderRadius:3,background:s.color}}/><span>{s.name}</span><strong style={{marginLeft:"auto"}}>{s.value}%</strong></div>)}</div></section>
      <section id="portfolio" style={{...panel,marginTop:20}}><div className={styles.dashboardHeading}><div><h2>Published portfolio</h2><small style={{color:"#a5a5ad"}}>Existing website projects</small></div><a href="/works/">View public gallery ↗</a></div><ul className={styles.projectList}>{portfolioOrder.map(slug=>{const project=projectInfo[slug];return <li key={slug} style={{borderColor:"#303136"}}><span><strong>{project.name}</strong><span className={styles.projectType}>{project.real?"Studio work":"Design concept"}</span></span><span style={{color:"#91c4af",fontSize:12}}>● Published</span><a href={"/works/"+slug+"/"}>View project ↗</a></li>})}</ul></section>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,180px),1fr))",gap:14,marginTop:20}}>{["Media Library","Settings","Security"].map((name,i)=><section key={name} id={["media","settings","security"][i]} style={panel}><h2>{name}</h2><p style={{color:"#a5a5ad",fontSize:13}}>Management features planned for a later phase.</p></section>)}</div>
    </div>
  </main>;
}
