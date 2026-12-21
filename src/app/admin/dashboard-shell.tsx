"use client";
import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./admin.module.css";

const items = [
["overview","Dashboard","M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"],
["portfolio","Portfolio","M3 6h7l2 3h9v11H3z"],
["stories","Studio Stories","M6 3h12v18H6z M10 8l5 4-5 4z"],
["media","Media Library","M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5"],
["inquiries","User Inquiries","M3 4h18v13H9l-6 4z M7 9h10 M7 13h6"],
["settings","Settings","M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5 5l3 3 M16 16l3 3 M5 19l3-3 M16 8l3-3 M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10"],
["security","Security","M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6"]
];
export default function DashboardShell({children,logout}:{children:ReactNode;logout:ReactNode}){
const [collapsed,setCollapsed]=useState(false);
const [mobile,setMobile]=useState(false);
const pathname=usePathname();
const active=pathname.split("/").filter(Boolean)[1] || "overview";
useEffect(()=>{setCollapsed(window.localStorage.getItem("soulmarks-sidebar")==="true")},[]);
function toggleSidebar(){const next=!collapsed;setCollapsed(next);window.localStorage.setItem("soulmarks-sidebar",String(next));}
return <main id="admin-content" className={styles.modernShell} data-collapsed={collapsed} data-mobile={mobile}>
<aside className={styles.modernSidebar}><div className={styles.sidebarBrand}><span className={styles.brandMark}>S</span><span className={styles.navLabel}>SOULMARKS</span></div>
<nav aria-label="Admin navigation">{items.map(([id,label,path])=><div key={id}>{(id==="overview"||id==="settings")&&<small className={styles.navGroup}>{id==="overview"?"WORKSPACE":"ACCOUNT"}</small>}<Link href={id==="overview"?"/admin/":"/admin/"+id+"/"} title={label} aria-label={label} aria-current={active===id?"location":undefined} onClick={()=>setMobile(false)}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg><span className={styles.navLabel}>{label}</span></Link></div>)}</nav>
<div className={styles.sidebarBottom}><a href="/" title="View website" aria-label="View website">↗ <span className={styles.navLabel}>View website</span></a>{logout}</div></aside>
<div className={styles.modernMain}><div className={styles.modernToolbar}><button type="button" className={styles.desktopToggle} onClick={toggleSidebar} aria-label={collapsed?"Expand sidebar":"Minimize sidebar"} aria-expanded={!collapsed}>☰</button><button type="button" className={styles.mobileToggle} onClick={()=>setMobile(v=>!v)} aria-label="Toggle navigation" aria-expanded={mobile}>☰</button><span>Studio workspace</span><span className={styles.toolbarAccount}>Admin</span></div><div className={styles.contentScroll}>{children}</div></div></main>
}
