import PortfolioEditor from "./portfolio-editor";
import { requireVerifiedOwner } from "@/lib/admin/access";
import { signOut } from "./actions";
import styles from "./admin.module.css";
import DashboardShell from "./dashboard-shell";

export default async function AdminWorkspace({section = "overview"}: {section?: string}) {
  await requireVerifiedOwner();
  const metrics = [["Total visitors","2,846","+12.8%","◎"],["Page views","8,429","+18.2%","▥"],["Portfolio projects","24","18 published","▧"],["Consultations","38","+8.4%","◇"]];
  const sources = [{name:"Organic search",value:42,color:"#d0b28d"},{name:"Instagram",value:30,color:"#829baf"},{name:"Direct",value:20,color:"#86ad9a"},{name:"Other",value:8,color:"#77737e"}];
  const panel = {background:"#231f1e",border:"1px solid #393333",borderRadius:12,padding:16,minWidth:0};
  return <DashboardShell logout={<form action={signOut}><button className={styles.secondary} title="Sign out" aria-label="Sign out">↪ <span className={styles.navLabel}>Sign out</span></button></form>}><div className={styles.modernContent}>
{section !== "overview" && section !== "portfolio" && <div className={styles.dashboardHeading}><div><div style={{fontSize:12,color:"#a5a5ad"}}>Workspace / {section}</div><h1 style={{fontSize:30}}>{({analytics:"Analytics",portfolio:"Portfolio",media:"Media Library",inquiries:"User Inquiries",settings:"Settings",security:"Security"} as Record<string,string>)[section]}</h1></div></div>}
{section==="overview" && <>      <section id="overview"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:24}}><div><div style={{fontSize:12,color:"#a5a5ad",marginBottom:8}}>Workspace / Dashboard</div><h1 style={{fontSize:30}}>Dashboard</h1><p style={{color:"#a5a5ad",margin:"8px 0 0"}}>Website analytics and studio monitoring · demonstration data.</p></div><div style={{display:"flex",gap:8,alignItems:"center"}}><span style={{border:"1px solid #45464c",padding:"7px 12px",borderRadius:7,fontSize:12}}>Last 7 days</span><span style={{background:"#33343a",padding:"7px 12px",borderRadius:7,fontSize:12}}>Demo data</span></div></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,180px),1fr))",gap:14}}>
      {metrics.map(([label,value,change,icon])=><div key={label} style={panel}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,color:"#b8b8c0",fontSize:13}}>{label}<span aria-hidden="true" style={{background:"#303136",borderRadius:8,padding:"5px 10px",color:"#d0b28d"}}>{icon}</span></div><strong style={{fontSize:30,display:"block",margin:"12px 0 5px",fontVariantNumeric:"tabular-nums"}}>{value}</strong><small style={{color:"#91c4af"}}>{change}</small><small style={{color:"#a5a5ad",marginLeft:6}}>{label==="Portfolio projects"?"":"vs prior week"}</small></div>)}
      </div></section>
</>}
{(section==="overview" || section==="analytics") && <>      <section id="analytics" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,320px),1fr))",gap:14,marginTop:20}}>
      <div style={panel}><div className={styles.dashboardHeading}><div><h2>Website traffic</h2><small style={{color:"#a5a5ad"}}>Daily visitors · illustrative</small></div><small style={{color:"#d0b28d"}}>● Visitors</small></div>
      <svg role="img" aria-label="Illustrative weekly traffic trending upward" viewBox="0 0 640 280" style={{width:"100%"}}>
      <defs><linearGradient id="traffic-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d0b28d" stopOpacity=".25"/><stop offset="1" stopColor="#d0b28d" stopOpacity="0"/></linearGradient></defs>
      {[30,80,130,180,230].map((y,i)=><g key={y}><line x1="45" x2="628" y1={y} y2={y} stroke="#3b3c42" strokeDasharray="4 5"/><text x="0" y={y+4} fill="#aaaab2" fontSize="12">{600-i*150}</text></g>)}
      <path d="M45 192 C80 190 105 135 142 148 S207 181 239 160 S300 65 336 85 S398 130 433 112 S495 54 530 60 S590 32 628 25 L628 230 L45 230 Z" fill="url(#traffic-fill)"/>
      <path d="M45 192 C80 190 105 135 142 148 S207 181 239 160 S300 65 336 85 S398 130 433 112 S495 54 530 60 S590 32 628 25" fill="none" stroke="#d0b28d" strokeWidth="3"/>
      {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=><text key={d} x={48+i*95} y="260" fill="#aaaab2" fontSize="13" textAnchor="middle">{d}</text>)}</svg></div>
      <div style={panel}><h2>Traffic sources</h2><small style={{color:"#a5a5ad"}}>Visitor acquisition · demo</small><div style={{width:142,height:142,margin:"20px auto",borderRadius:"50%",background:"conic-gradient(#d0b28d 0% 42%,#829baf 42% 72%,#86ad9a 72% 92%,#77737e 92% 100%)",display:"grid",placeItems:"center"}}><div style={{width:106,height:106,borderRadius:"50%",background:"#231f1e",display:"grid",placeContent:"center",textAlign:"center"}}><strong style={{fontSize:24}}>2,846</strong><small>Visitors</small></div></div>
      {sources.map(s=><div key={s.name} style={{display:"flex",alignItems:"center",gap:9,marginTop:10,fontSize:13}}><span style={{width:9,height:9,borderRadius:3,background:s.color}}/><span>{s.name}</span><strong style={{marginLeft:"auto"}}>{s.value}%</strong></div>)}</div></section>
</>}
{section==="overview" && <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,260px),1fr))",gap:14,marginTop:20}}>{[{title:"Engagement",rows:[["Sessions","3,410"],["Pages per session","2.47"],["Average session","2m 18s"]]},{title:"Top pages",rows:[["Home","3,120"],["Our Work","2,450"],["Contact","860"]]},{title:"Devices",rows:[["Mobile","68%"],["Desktop","27%"],["Tablet","5%"]]}].map(group=><div key={group.title} style={panel}><h2>{group.title}</h2><small>Demo data</small>{group.rows.map(([label,value])=><div key={label} style={{display:"flex",justifyContent:"space-between",gap:12,padding:"12px 0",borderBottom:"1px solid #393333"}}><span>{label}</span><strong>{value}</strong></div>)}</div>)}</section>}
{section==="portfolio" && <PortfolioEditor/>}
{section==="inquiries" && <>      <section id="inquiries" style={{...panel,marginTop:14}}><div className={styles.dashboardHeading}><div><h2>User Inquiries</h2><small>Sample consultation requests · demo only</small></div></div><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13,textAlign:"left"}}><thead><tr>{["Customer","Subject","Status"].map(h=><th key={h} style={{padding:10,borderBottom:"1px solid #493e3b"}}>{h}</th>)}</tr></thead><tbody>{[["Sample customer A","Custom tattoo consultation","New"],["Sample customer B","Appointment availability","Pending"],["Sample customer C","Design inquiry","Replied"]].map(row=><tr key={row[0]}>{row.map(cell=><td key={cell} style={{padding:10,borderBottom:"1px solid #393333"}}>{cell}</td>)}</tr>)}</tbody></table></div></section>
</>}
{["media","settings","security"].includes(section) && <section style={panel}><p>Management features planned for a later phase.</p></section>}
</div></DashboardShell>;
}
