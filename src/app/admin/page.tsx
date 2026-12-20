import { requireVerifiedOwner } from "@/lib/admin/access";
import { portfolioOrder, projectInfo } from "@/lib/seo";
import { signOut } from "./actions";
import styles from "./admin.module.css";

export default async function AdminPage() {
  await requireVerifiedOwner();
  const metrics = [["Total visitors","2,846","+12.8%"],["Page views","8,429","+18.2%"],["Portfolio projects","24","18 published"],["Consultations","38","+8.4%"]];
  return <main id="admin-content" style={{display:"flex",flexWrap:"wrap",minHeight:"calc(100vh - 80px)",background:"#19191b"}}>
    <aside style={{flex:"1 1 220px",maxWidth:260,padding:24,background:"#131315"}}>
      <nav aria-label="Admin navigation" style={{display:"grid",gap:16}}>
        <small>WORKSPACE</small>
        <a href="#overview">▦ Overview</a><a href="#analytics">↗ Analytics</a><a href="#portfolio">▤ Portfolio</a><a href="#media">▧ Media Library</a>
        <hr/><small>ACCOUNT</small><a href="#settings">⚙ Settings</a><a href="#security">Security</a>
        <form action={signOut}><button className={styles.secondary}>Sign out</button></form>
      </nav>
    </aside>
    <div style={{flex:"4 1 300px",minWidth:0,padding:"clamp(16px,3vw,40px)"}}>
      <section id="overview"><div className={styles.dashboardHeading}><h1>Overview</h1><small>Demo data</small></div><p>Welcome back, Admin</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))",gap:12}}>
      {metrics.map(([label,value,change])=><div key={label} style={{background:"#252528",borderRadius:10,padding:20}}><div>{label}</div><strong style={{fontSize:30,display:"block"}}>{value}</strong><small style={{color:"#91c4af"}}>{change}</small></div>)}
      </div></section>
      <section id="analytics" style={{background:"#252528",borderRadius:10,padding:20,marginTop:16}}>
      <div className={styles.dashboardHeading}><h2>Website traffic</h2><small>Last 7 days · Demo</small></div>
      <svg role="img" aria-label="Illustrative weekly traffic trending upward" viewBox="0 0 640 220" style={{width:"100%",maxHeight:300}}>
      {[30,80,130,180].map(y=><line key={y} x1="12" x2="628" y1={y} y2={y} stroke="#454548" strokeDasharray="5 6"/>)}
      <path d="M12 170 L115 130 L218 148 L320 65 L423 100 L526 42 L628 15 L628 190 L12 190 Z" fill="#c3aa88" opacity=".12"/>
      <path d="M12 170 L115 130 L218 148 L320 65 L423 100 L526 42 L628 15" fill="none" stroke="#c3aa88" strokeWidth="4"/>
      {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=><text key={d} x={22+i*99} y="214" fill="#ccc" fontSize="13" textAnchor="middle">{d}</text>)}
      </svg>
      <h2>Traffic sources</h2>{[["Organic search",42],["Instagram",30],["Direct",20],["Other",8]].map(([name,n])=><div key={name} style={{marginTop:12}}>{name} · {n}%<div style={{height:6,background:"#414145",borderRadius:4}}><div style={{height:6,width:n+"%",background:"#c3aa88",borderRadius:4}}/></div></div>)}
      </section>
      <section id="portfolio" style={{background:"#252528",borderRadius:10,padding:20,marginTop:16}}><h2>Published portfolio</h2><ul className={styles.projectList}>{portfolioOrder.map(slug=>{const project=projectInfo[slug];return <li key={slug}><span><strong>{project.name}</strong><span className={styles.projectType}>{project.real?"Studio work":"Design concept"}</span></span><a href={"/works/"+slug+"/"}>View project ↗</a></li>})}</ul></section>
      {["Media Library","Settings","Security"].map((name,i)=><section key={name} id={["media","settings","security"][i]} style={{background:"#252528",borderRadius:10,padding:20,marginTop:16}}><h2>{name}</h2><p>Management features planned for a later phase.</p></section>)}
    </div>
  </main>;
}
