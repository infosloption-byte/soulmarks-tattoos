import type { Metadata } from "next";
import { Navigation } from "@/components/navigation";
import { SiteFooter } from "@/components/site-footer";
import { requirePage } from "@/lib/site-content";
export const metadata: Metadata = { title: "Page not found | Soulmarks Tattoos", robots: { index:false, follow:true } };
export default function NotFound() {
  return <><Navigation route="__not-found"/><main id="home" tabIndex={-1} className="wrap release-error">
    <img className="error-logo" src="/assets/logo-emblem.webp" width="76" height="76" alt="Soulmarks Tattoos"/>
    <div className="eyebrow">404 / Page not found</div><h1>Lost the <span style={{color:"var(--red)"}}>trail.</span></h1>
    <p>This page could not be found. Explore the ink archive or return to the Soulmarks homepage.</p>
    <div className="actions"><a className="btn" href="/">Back home ↗</a><a className="btn ghost" href="/works/">Our work ↗</a></div>
  </main><SiteFooter markup={requirePage("").footer}/></>;
}
